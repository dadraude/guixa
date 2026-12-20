<?php

namespace Guixa\Membership\Application;

use Guixa\Membership\Domain\Account;
use Guixa\Membership\Domain\AccountRepository;
use Guixa\Membership\Domain\Error\EmailAlreadyInUse;
use Guixa\Membership\Domain\Error\ProducerAlreadyHasAccount;
use Guixa\Membership\Domain\Error\UnknownProducer;
use Guixa\Membership\Domain\HouseholdRepository;
use Guixa\Membership\Domain\ProducerDirectory;
use Guixa\Membership\Domain\ValueObject\Email;
use Guixa\Shared\Application\Actor;
use Guixa\Shared\Application\TransactionRunner;
use Illuminate\Support\Facades\Gate;

final class InviteProducerAccount
{
    public function __construct(
        private readonly ProducerDirectory $producers,
        private readonly HouseholdRepository $households,
        private readonly AccountRepository $accounts,
        private readonly SendInvitation $sendInvitation,
        private readonly TransactionRunner $transactions,
    ) {}

    /** @return string the new account's id */
    public function __invoke(Actor $actor, string $producerId, string $name, string $email): string
    {
        Gate::forUser($actor)->authorize('manage');

        return $this->transactions->run(function () use ($producerId, $name, $email): string {
            // Serialize with producer role suspension/restoration, including the first invitation.
            $this->households->lockMembershipChanges();
            $active = $this->producers->isActive($producerId) ?? throw UnknownProducer::withId($producerId);

            if ($this->accounts->producerHasAccount($producerId)) {
                throw ProducerAlreadyHasAccount::for($producerId);
            }

            $address = Email::from($email);
            if ($this->accounts->emailIsTaken($address)) {
                throw EmailAlreadyInUse::for($address->value);
            }

            $account = Account::inviteProducer($this->accounts->nextId(), $name, $address, $producerId);
            if (! $active) {
                $account->suspendProducerRole();
            }
            $this->accounts->save($account);
            ($this->sendInvitation)($account);

            return $account->id;
        });
    }
}

<?php

namespace Guixa\Membership\Domain;

/** Port to the Catalog context for producer invitations. */
interface ProducerDirectory
{
    /** Null when the producer does not exist. */
    public function isActive(string $producerId): ?bool;
}

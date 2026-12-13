<?php

namespace Guixa\Ordering\Domain;

/**
 * Which lines of an order carry the *will not be delivered* mark (R3b, R6c). While a producer order is not sent the
 * mark is derived on every read: the product is outside the weekly offer, unavailable in the cycle, or its producer does not take
 * part in the cycle. `send` stores it (D9), and from then on the stored mark is what counts.
 */
final class NotDeliveredMarks
{
    public function __construct(
        private readonly ProductCatalog $catalog,
        private readonly ProductAvailabilityRepository $availability,
        private readonly OrderRepository $orders,
    ) {}

    /**
     * The marks to show: stored for the lines of a sent producer order, derived for the others.
     *
     * @return array<string, true> product ids of the marked lines
     */
    public function of(Cycle $cycle, Order $order): array
    {
        return $this->ofAll($cycle, [$order])[$order->id];
    }

    /**
     * The marks to show for every given order of the cycle, reading what they share once: the cycle's unavailable
     * products and each product's catalog entry. `of` is this for one order, so both always agree.
     *
     * @param  list<Order>  $orders
     * @return array<string, array<string, true>> marked product ids per order id
     */
    public function ofAll(Cycle $cycle, array $orders): array
    {
        return $this->marks($cycle, $orders, useSentSnapshot: true);
    }

    /** @return array<string, true> product ids of the marked lines as of now */
    public function derivedOf(Cycle $cycle, Order $order): array
    {
        return $this->derivedOfAll($cycle, [$order])[$order->id];
    }

    /**
     * The derived marks shared by sending, the scheduler and the manual-send read.
     *
     * @param  list<Order>  $orders
     * @return array<string, array<string, true>>
     */
    public function derivedOfAll(Cycle $cycle, array $orders): array
    {
        return $this->marks($cycle, $orders, useSentSnapshot: false);
    }

    /**
     * @param  list<Order>  $orders
     * @return array<string, array<string, true>>
     */
    private function marks(Cycle $cycle, array $orders, bool $useSentSnapshot): array
    {
        $unavailable = null;
        $included = null;
        $orderable = [];
        $marksByOrder = [];

        foreach ($orders as $order) {
            $stored = null;
            $marked = [];

            foreach ($order->lines() as $line) {
                if ($useSentSnapshot && $cycle->isSent($line->producerId)) {
                    $stored ??= array_flip($this->orders->notDeliveredProductIds($order->id));
                    $isMarked = isset($stored[$line->productId]);
                } else {
                    $unavailable ??= array_flip($this->availability->unavailableIn($cycle->id));
                    $included ??= $this->availability->includedIn($cycle->id);
                    $orderable[$line->productId] ??= $this->catalog->orderable($line->productId, $included) !== null;
                    $isMarked = ! $cycle->isParticipating($line->producerId)
                        || isset($unavailable[$line->productId])
                        || ! $orderable[$line->productId];
                }

                if ($isMarked) {
                    $marked[$line->productId] = true;
                }
            }

            $marksByOrder[$order->id] = $marked;
        }

        return $marksByOrder;
    }
}

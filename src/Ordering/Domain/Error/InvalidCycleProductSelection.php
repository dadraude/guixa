<?php

namespace Guixa\Ordering\Domain\Error;

use DomainException;

final class InvalidCycleProductSelection extends DomainException
{
    public static function create(): self
    {
        return new self('The selected products do not match the weekly catalogue of the participating producers.');
    }
}

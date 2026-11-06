<?php
declare(strict_types=1);

namespace CalcV2\Calculation;

use RuntimeException;

/** A proposal request that cannot be completed; $details tells the browser which items failed. */
final class ProposalException extends RuntimeException
{
    /** @param array<string,mixed> $details */
    public function __construct(string $message, public readonly array $details = [], public readonly int $status = 422)
    {
        parent::__construct($message);
    }
}

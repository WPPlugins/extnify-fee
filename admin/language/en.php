<?php
/**
 * Admin UI strings for Extnify Fee Rules (free).
 * Plain English, NOT wrapped in __() (OCM convention: the form resolves
 * entry_<name> / help_<name> / placeholder_<name> by field name).
 */
defined( 'ABSPATH' ) || exit;

return array(

    // ── Global settings ────────────────────────────────────────────────────
    'entry_heading'      => 'Heading',
    'help_heading'       => 'Section heading that would appear before the fee list during checkout.',
    'placeholder_heading'=> 'Fees',

    'entry_sort_order'   => 'Sort Order',
    'help_sort_order'    => 'Sorting order among fees created by Extnify Fee Rules.',

    'entry_status'       => 'Status',
    'help_status'        => 'Enable/Disable Extnify Fee Rules.',

    'entry_debug'        => 'Debugging',
    'help_debug'         => 'Enable to log why a fee was or was not applied at checkout.',

    // ── Method: General ────────────────────────────────────────────────────
    'entry_display'      => 'Admin Name',
    'help_display'       => 'For admin use only. Helps you tell one fee from another when they share a title.',

    'entry_name'         => 'Fee/Discount Title',
    'help_name'          => 'The title shown to the customer on the cart/checkout totals line.',

    'entry_tax_class_id' => 'Tax Class',
    'help_tax_class_id'  => 'Select the Tax Class to apply to the fee. Choose None for a non-taxable fee.',

    'help_method_status' => 'Enable/Disable this particular fee only.',

    // ── Method: Generic Rules ──────────────────────────────────────────────
    'entry_geo_zone'     => 'Shipping Zone',
    'help_geo_zone'      => 'Apply this fee only when the customer\'s shipping address falls within the selected WooCommerce Zone(s). Uncheck "For Any" to pick specific zones. Zones are managed at WooCommerce → Settings → Shipping.',

    'entry_payment'      => 'Payment Method',
    'help_payment'       => 'Apply this fee only when the customer chooses one of the selected payment methods. Uncheck "For Any" to pick specific methods.',

    'entry_shipping'     => 'Shipping Method',
    'help_shipping'      => 'Apply this fee only when the customer chooses one of the selected shipping methods. Uncheck "For Any" to pick specific methods.',

    // ── Method: Price Setting ──────────────────────────────────────────────
    'entry_rate_type'    => 'Fee/Discount By',
    'help_rate_type'     => 'How the amount is calculated. Free supports a Flat Amount (a plain number, or a percentage of the cart subtotal).',

    'entry_cost'         => 'Fee/Discount Amount',
    'placeholder_cost'   => 'Fee/Discount Amount — e.g. -10% or 10% or 10',
    'help_cost'          => 'A percentage is allowed. For a discount, enter a negative value — e.g. -10% or 10% or 10.',
);

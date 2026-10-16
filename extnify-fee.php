<?php
/**
 * Plugin Name:       Extnify Fee Rules for WooCommerce
 * Plugin URI:        https://extnify.com/platforms/woocommerce
 * Description:       Conditional cart fees for WooCommerce — flat or percentage fees, gated by shipping zone, payment method or shipping method.
 * Version:           1.0.0
 * Author:            Extnify Labs LLC
 * Author URI:        https://extnify.com
 * License:           GPLv2 or later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       extnify-fee
 * Domain Path:       /languages
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * Requires Plugins:  woocommerce
 * WC requires at least: 7.1.0
 * WC tested up to:      11.0.1
 *
 * @package Extnify Fee Rules
 */

defined( 'ABSPATH' ) || exit;

// Build identity: FALSE = free build → no license verification, no phone-home.
// Free and Pro ship under the SAME slug + main file, so they can never be active
// together (installing one replaces the other in place) — this free build always
// defines the flag.
defined( 'EXTNIFY_DISTRIBUTION' ) || define( 'EXTNIFY_DISTRIBUTION', false );

register_activation_hook( __FILE__, function() {
    require_once plugin_dir_path( __FILE__ ) . 'admin/model.php';
    XFee_Model::create_table();
} );

// Metadata single-source-of-truth (keep the PHP header above in sync — WordPress
// reads that directly). Constants are uniquely prefixed (XFEE_*) so this free
// plugin can never collide with the paid Extnify Fee Rules Pro (which uses EXTNIFY_*).
// Closure-wrapped so $meta stays function-scoped (no global variable).
( function () {
	$meta = json_decode( file_get_contents( plugin_dir_path( __FILE__ ) . 'extnify.json' ), true );

	define( 'XFEE_PLUGIN_VERSION',     $meta['version'] );
	define( 'XFEE_PLUGIN_NAME',        $meta['name'] );
	define( 'XFEE_PLUGIN_TEXT_DOMAIN', $meta['text_domain'] );
	define( 'XFEE_PLUGIN_REQUIRES_WC', $meta['requires_wc'] );
	define( 'XFEE_PLUGIN_TESTED_WC',   $meta['tested_wc'] );
	define( 'XFEE_PLUGIN_PATH',        plugin_dir_path( __FILE__ ) );
	define( 'XFEE_PLUGIN_URL',         plugin_dir_url( __FILE__ ) );
	define( 'XFEE_PLUGIN_FILE',        __FILE__ );

	// Build-set "Upgrade to Pro" target. The WordPress.org build ships a URL (shows
	// the card); the WooCommerce build ships "" (hides it, WooCommerce owns the upsell).
	define( 'XFEE_UPGRADE_URL', isset( $meta['upgrade_url'] ) ? (string) $meta['upgrade_url'] : '' );
} )();

// Declare WooCommerce feature compatibility (HPOS + block cart/checkout). Required
// for the WooCommerce Marketplace; without it WooCommerce flags the plugin as
// incompatible on Settings → Advanced → Features.
add_action( 'before_woocommerce_init', function() {
    if ( class_exists( \Automattic\WooCommerce\Utilities\FeaturesUtil::class ) ) {
        \Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility( 'custom_order_tables',  __FILE__, true );
        \Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility( 'cart_checkout_blocks', __FILE__, true );
    }
} );

add_action( 'plugins_loaded', function() {

    if ( ! class_exists( 'WooCommerce' ) ) {
        add_action( 'admin_notices', function() {
            echo '<div class="error"><p>'
                . esc_html( XFEE_PLUGIN_NAME . ' requires WooCommerce to be installed and active.' )
                . '</p></div>';
        } );
        return;
    }

    require_once XFEE_PLUGIN_PATH . 'bootstrap.php';
    XFee_Plugin::instance();

} );

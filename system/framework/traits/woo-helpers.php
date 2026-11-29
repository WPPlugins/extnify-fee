<?php
/**
 * Extnify_Fee_Woo_Helpers — WooCommerce-specific admin helpers shared across plugins:
 * shipping-rate cache busting, zone (country→state) lookup, and brand
 * taxonomy detection. Composed into an admin controller.
 */
defined( 'ABSPATH' ) || exit;

trait Extnify_Fee_Woo_Helpers {

    public function ajax_get_zones() {
        check_ajax_referer( 'ext_method_action', 'nonce' );
        $countries = isset( $_POST['countries'] )
            ? array_map( 'sanitize_key', (array) wp_unslash( $_POST['countries'] ) )
            : array();
        $zones     = $this->get_zones_for_countries( $countries );
        wp_send_json_success( array( 'zones' => $zones ) );
    }

    public function get_zones_for_countries( array $countries ) {
        $zones = array();
        foreach ( $countries as $code ) {
            $states = WC()->countries->get_states( $code );
            if ( ! $states ) continue;
            $country_name = WC()->countries->countries[ $code ] ?? $code;
            foreach ( $states as $state_code => $state_name ) {
                $zones[] = array(
                    'value' => $code . ':' . $state_code,
                    'name'  => \Extnify\Fee\Ui\Misc::decode( $country_name . ' — ' . $state_name ),
                );
            }
        }
        return $zones;
    }

    public function get_brand_taxonomy() {
        foreach ( array( 'product_brand', 'pwb-brand', 'pa_brand', 'yith_product_brand' ) as $tax ) {
            if ( taxonomy_exists( $tax ) ) {
                return $tax;
            }
        }
        return null;
    }

    public function ajax_clear_cache() {
        check_ajax_referer( 'ext_method_action', 'nonce' );
        if ( ! current_user_can( 'manage_woocommerce' ) ) {
            wp_send_json_error( array( 'message' => __( 'Permission denied.', 'extnify-fee' ) ) );
        }
        // Bust WC shipping rate transient cache — does NOT touch customer sessions or cart data
        WC_Cache_Helper::get_transient_version( 'shipping', true );
        wp_send_json_success( array( 'message' => __( 'Shipping cache cleared. Customers will see updated rates on their next page load.', 'extnify-fee' ) ) );
    }
}

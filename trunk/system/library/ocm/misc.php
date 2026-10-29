<?php
namespace Extnify\XFee\Ocm;

defined( 'ABSPATH' ) || exit;

final class Misc {
    private $basename;

    public function __construct( $basename = '' ) {
        $this->basename = $basename;
    }

    public function setBasename( $basename ) {
        $this->basename = $basename;
        return $this;
    }

    // -------------------------------------------------------------------------
    // Tabs — WooCommerce-style URL-based nav (replaces OC Bootstrap ul/li tabs)
    // -------------------------------------------------------------------------

    public function getTabs( $id, $tabs, $param = 'tab' ) {
        $active  = self::activeTab( $tabs, $param );
        $markup  = '<nav class="nav-tab-wrapper woo-nav-tab-wrapper" id="' . esc_attr( $id ) . '">';
        foreach ( $tabs as $slug => $tab ) {
            $label     = is_array( $tab ) ? $tab['label'] : $tab;
            $url       = add_query_arg( $param, $slug );
            $is_active = ( $slug === $active );
            $markup   .= '<a href="' . esc_url( $url ) . '" class="nav-tab' . ( $is_active ? ' nav-tab-active' : '' ) . '">' . esc_html( $label ) . '</a>';
        }
        $markup .= '</nav>';
        return $markup;
    }

    public function getTabContent( $tabs, $active ) {
        if ( ! isset( $tabs[ $active ]['callback'] ) ) {
            return '';
        }
        $body = (string) call_user_func( $tabs[ $active ]['callback'], $active );
        return '<div class="tab-content" id="tab-' . esc_attr( $active ) . '">' . $body . '</div>';
    }

    public static function activeTab( $tabs, $param = 'tab' ) {
        $requested = sanitize_key( isset( $_GET[ $param ] ) ? $_GET[ $param ] : '' ); // phpcs:ignore WordPress.Security.NonceVerification.Recommended -- read-only tab routing
        return isset( $tabs[ $requested ] ) ? $requested : array_key_first( $tabs );
    }

    /**
     * Decode HTML entities once, so a later esc_html()/JS escape doesn't
     * double-encode names WordPress already returns encoded (e.g. term names
     * like "Phones &amp; PDAs"). Safe no-op on already-raw strings.
     */
    public static function decode( $s ) {
        return html_entity_decode( (string) $s, ENT_QUOTES );
    }

    // -------------------------------------------------------------------------
    // Form open / close
    // -------------------------------------------------------------------------

    public function getOpen( $basename = '', $method = 'post' ) {
        $group = $basename ?: $this->basename;
        return '<form method="' . esc_attr( $method ) . '" action="" enctype="multipart/form-data">'
             . wp_nonce_field( $group . '_save', $group . '_nonce', true, false )
             . '<table class="form-table" role="presentation"><tbody>';
    }

    public function getClose( $button_text = '' ) {
        $button_text = $button_text ?: __( 'Save Settings', 'extnify-fee' );
        return '</tbody></table>' . get_submit_button( $button_text ) . '</form>';
    }

    // -------------------------------------------------------------------------
    // Notice / Alert
    // -------------------------------------------------------------------------

    public function getHelpTag( $text, $type = 'info' ) {
        $allowed = array( 'success', 'error', 'warning', 'info' );
        $type    = in_array( $type, $allowed, true ) ? $type : 'info';
        return '<div class="notice notice-' . esc_attr( $type ) . ' inline"><p>' . wp_kses_post( $text ) . '</p></div>';
    }

    // -------------------------------------------------------------------------
    // Button
    // -------------------------------------------------------------------------

    public function getButton( $params ) {
        $type  = isset( $params['type'] ) ? $params['type'] : 'secondary';
        $class = 'button button-' . esc_attr( $type );
        if ( ! empty( $params['class'] ) ) {
            $class .= ' ' . esc_attr( $params['class'] );
        }
        $icon  = ! empty( $params['icon'] ) ? '<span class="dashicons ' . esc_attr( $params['icon'] ) . '"></span>&nbsp;' : '';
        $title = $icon . ( ! empty( $params['title'] ) ? esc_html( $params['title'] ) : '' );
        $help  = ! empty( $params['help'] ) ? ' title="' . esc_attr( $params['help'] ) . '"' : '';
        return '<button class="' . $class . '"' . $help . ' type="button">' . $title . '</button>';
    }

    // -------------------------------------------------------------------------
    // Splitted input row (kept from original)
    // -------------------------------------------------------------------------

    public function getSplittedInput( $splits, $values, $texts, $domain = '' ) {
        $return = '<div class="wp-clearfix ocm-split-row">';
        foreach ( $splits as $name ) {
            $input_name  = $domain ? $domain . '[' . $name . ']' : $name;
            $placeholder = isset( $texts[ 'placeholder_' . $name ] ) ? $texts[ 'placeholder_' . $name ] : '';
            $value       = isset( $values[ $name ] ) ? $values[ $name ] : '';
            $return .= '<span class="ocm-split-col">';
            $return .= '<input placeholder="' . esc_attr( $placeholder ) . '" class="regular-text" type="text" name="' . esc_attr( $input_name ) . '" value="' . esc_attr( $value ) . '" />';
            $return .= '</span>';
        }
        $return .= '</div>';
        return $return;
    }

    // -------------------------------------------------------------------------
    // Table skeleton
    // -------------------------------------------------------------------------

    public function getTableSkeleton( $headings, $body = '__TBODY__', $footer = '', $classes = array() ) {
        $return  = '<table class="wp-list-table widefat fixed striped">';
        $return .= '<thead><tr>';
        foreach ( $headings as $heading ) {
            $title  = is_array( $heading ) ? ( isset( $heading['title'] ) ? $heading['title'] : '' ) : $heading;
            $class  = is_array( $heading ) && isset( $heading['class'] ) ? ' class="' . esc_attr( $heading['class'] ) . '"' : '';
            $help   = is_array( $heading ) && ! empty( $heading['help'] ) ? $heading['help'] : '';
            $tip    = $help ? ' <span class="ocm-tip" tabindex="0"><span class="ocm-tip-bubble">' . wp_kses_post( $help ) . '</span></span>' : '';
            $return .= '<th scope="col"' . $class . '>' . esc_html( $title ) . $tip . '</th>';
        }
        $return .= '</tr></thead>';
        $return .= '<tbody>' . $body . '</tbody>';
        if ( $footer ) {
            $return .= '<tfoot>' . $footer . '</tfoot>';
        }
        $return .= '</table>';
        return $return;
    }

    // -------------------------------------------------------------------------
    // CSV export helper (kept from original, no OC deps)
    // -------------------------------------------------------------------------

    public function getCSV( $data, $fields ) {
        $csv_terminated = "\n";
        $csv_separator  = ',';
        $csv_enclosed   = '"';
        $csv_escaped    = '\\';
        $csv = '';
        foreach ( $fields as $field ) {
            $csv .= $csv_enclosed . str_replace( $csv_enclosed, $csv_escaped . $csv_enclosed, stripslashes( $field ) ) . $csv_enclosed;
            $csv .= $csv_separator;
        }
        $csv  = rtrim( $csv, $csv_separator );
        $csv .= $csv_terminated;
        if ( $data && is_array( $data ) ) {
            foreach ( $data as $single ) {
                foreach ( $fields as $field ) {
                    $field = str_replace( array( '{', '}' ), '', $field );
                    $csv  .= $csv_enclosed . str_replace( $csv_enclosed, $csv_escaped . $csv_enclosed, stripslashes( $single[ $field ] ) ) . $csv_enclosed;
                    $csv  .= $csv_separator;
                }
                $csv .= $csv_terminated;
            }
        }
        return $csv;
    }
}

<?php
namespace Extnify\XFee\Ocm\Elements;

defined( 'ABSPATH' ) || exit;

final class Inputgroup extends Base {
    public function get( $params ) {
        $params['element'] = $this->getElement( $params );
        return $this->render( $params );
    }
    private function getElement( $params ) {
        if ( ! isset( $params['attrs'] ) ) {
            $params['attrs'] = '';
        }
        $element = '<div class="wp-clearfix ocm-inputgroup xform-' . esc_attr( $params['type'] ) . '">';
        if ( isset( $params['addon'] ) && $params['addon'] ) {
            $element .= '<span class="ocm-input-addon">' . esc_html( $params['addon'] ) . '</span>';
        }
        $element .= ' <input type="text" name="{name}" value="{preset}" placeholder="{placeholder}" class="regular-text ' . $params['plain_name'] . '" ' . $params['attrs'] . ' id="{id}" />';
        if ( isset( $params['button'] ) && $params['button'] ) {
            $element .= '<button type="button" class="button">' . esc_html( $params['button'] ) . '</button>';
        }
        $element .= '</div>';
        return $element;
    }
}

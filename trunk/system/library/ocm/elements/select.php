<?php
namespace Extnify\XFee\Ocm\Elements;

defined( 'ABSPATH' ) || exit;

final class Select extends Base {
    public function get( $params ) {
        $params['element'] = $this->getElement( $params );
        return $this->render( $params );
    }
    private function getElement( $params ) {
        $element = '<select name="{name}" id="{id}">';
        foreach ( $params['options'] as $option ) {
            $selected  = $option['value'] == $params['preset'] ? '{selected}' : '';
            $element  .= '<option ' . $selected . ' value="' . esc_attr( $option['value'] ) . '">' . esc_html( $option['name'] ) . '</option>';
        }
        $element .= '</select>';
        return $element;
    }
}

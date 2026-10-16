<?php
namespace Extnify\XFee\Ocm\Elements;

defined( 'ABSPATH' ) || exit;

final class Radio extends Base {
    public function get( $params ) {
        $params['element'] = $this->getElement( $params );
        return $this->render( $params );
    }
    private function getElement( $params ) {
        $element = '';
        foreach ( $params['options'] as $option ) {
            $checked  = $option['value'] == $params['preset'] ? '{checked}' : '';
            $element .= '<label>
                            <input type="radio" name="{name}" value="' . esc_attr( $option['value'] ) . '" ' . $checked . ' />&nbsp;' . esc_html( $option['name'] ) .
                        '</label>';
        }
        return $element;
    }
}

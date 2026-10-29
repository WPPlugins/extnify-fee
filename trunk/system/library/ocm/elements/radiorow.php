<?php
namespace Extnify\XFee\Ocm\Elements;

defined( 'ABSPATH' ) || exit;

final class Radiorow extends Base {
    public function get( $params ) {
        $params['element'] = $this->getElement( $params );
        return $this->render( $params );
    }
    private function getElement( $params ) {
        $element = '';
        $layout  = isset( $params['layout'] ) && $params['layout'] ? $params['layout'] : 'vertical';
        foreach ( $params['options'] as $option ) {
            $checked = $option['value'] == $params['preset'] ? '{checked}' : '';
            $class   = $layout === 'horizontal' ? 'class="radio-inline"' : '';
            if ( $layout === 'vertical' ) {
                $element .= '<div class="radio">';
            }
            $element .= '<label ' . $class . '>
                                <input type="radio" name="{name}" value="' . esc_attr( $option['value'] ) . '" ' . $checked . ' />&nbsp;' . esc_html( $option['name'] ) .
                            '</label>';
            if ( $layout === 'vertical' ) {
                $element .= ' </div>';
            }
        }
        return $element;
    }
}

<?php
namespace Extnify\XFee\Ocm\Elements;

defined( 'ABSPATH' ) || exit;

final class Autofill extends Base {
    public function get( $params ) {
        $params['element'] = $this->getElement( $params );
        return $this->render( $params );
    }
    private function getElement( $params ) {
        $browser  = isset( $params['browser'] ) ? esc_attr( $params['browser'] ) : '';
        $br_attr  = $browser ? ' data-browser="' . $browser . '"' : '';

        $element  = '<div class="ext-autofill-wrap" data-name="{name}">';
        $element .= '<div class="ext-autofill-selected">';
        foreach ( $params['options'] as $option ) {
            $element .= '<span class="ext-tag">' . esc_html( $option['name'] )
                      . '<input type="hidden" name="{name}" value="' . esc_attr( $option['value'] ) . '" />'
                      . '<button type="button" class="ext-tag-remove" tabindex="-1">&times;</button>'
                      . '</span>';
        }
        $element .= '</div>';
        $element .= '<input type="text" placeholder="{text_free_search}" class="regular-text ext-autofill-search"' . $br_attr . ' />';
        $element .= '<div><button type="button" class="button button-small ext-autofill-remove-all">{text_remove_all}</button></div>';
        $element .= '<div class="ext-autofill-list"></div>';
        $element .= '</div>';
        return $element;
    }
}

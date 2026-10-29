<?php
namespace Extnify\XFee\Ocm\Elements;

defined( 'ABSPATH' ) || exit;

final class Image extends Base {
    public function get( $params ) {
        $params['element'] = $this->getElement( $params );
        return $this->render( $params );
    }
    private function getElement( $params ) {
        $thumb = ! empty( $params['preset'] )
            ? wp_get_attachment_image_url( (int) $params['preset'], 'thumbnail' )
            : '';
        $placeholder = ! empty( $params['placeholder'] ) ? $params['placeholder'] : '';

        $element  = '<div class="ocm-image-upload">';
        $element .= '<img src="' . esc_url( $thumb ?: $placeholder ) . '" id="thumb-{id}" class="ocm-image-preview" style="max-width:100px;" />';
        $element .= '<input type="hidden" name="{name}" value="{preset}" id="input-{id}" />';
        $element .= '<button type="button" class="button ocm-select-image" data-target="#input-{id}" data-thumb="#thumb-{id}">'
                  . esc_html__( 'Select Image', 'extnify-fee' ) . '</button>';
        $element .= '<button type="button" class="button ocm-remove-image" data-target="#input-{id}" data-thumb="#thumb-{id}">'
                  . esc_html__( 'Remove', 'extnify-fee' ) . '</button>';
        $element .= '</div>';
        return $element;
    }
}

<?php
namespace Extnify\XFee\Ocm\Elements;

defined( 'ABSPATH' ) || exit;

final class Textarea extends Base {
    public function get( $params ) {
        $params['element'] = $this->getElement( $params );
        return $this->render( $params );
    }
    private function getElement( $params ) {
        $class = 'large-text';
        if ( ! empty( $params['class'] ) && strpos( $params['class'], 'editor' ) !== false ) {
            $class .= ' editor';
        }
        return '<textarea class="' . $class . '" name="{name}" id="{id}" placeholder="{placeholder}" rows="{rows}" cols="50">{preset}</textarea>';
    }
}

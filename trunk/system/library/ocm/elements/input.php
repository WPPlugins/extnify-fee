<?php
namespace Extnify\XFee\Ocm\Elements;

defined( 'ABSPATH' ) || exit;

final class Input extends Base {
    public function get( $params ) {
        $params['element'] = $this->getElement( $params );
        return $this->render( $params );
    }
    private function getElement( $params ) {
        return '<input type="{type}" name="{name}" value="{preset}" placeholder="{placeholder}" class="regular-text ' . $params['plain_name'] . '" id="{id}" />';
    }
}

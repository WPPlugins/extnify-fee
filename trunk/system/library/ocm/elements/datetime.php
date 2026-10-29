<?php
namespace Extnify\XFee\Ocm\Elements;

defined( 'ABSPATH' ) || exit;

final class Datetime extends Base {
    public function get( $params ) {
        $params['element'] = $this->getElement( $params );
        return $this->render( $params );
    }
    private function getElement( $params ) {
        $type = 'datetime-local';
        if ( ! empty( $params['date'] ) && $params['date'] ) {
            $type = 'date';
        }
        if ( ! empty( $params['time'] ) && $params['time'] ) {
            $type = 'time';
        }
        return '<input type="' . $type . '" name="{name}" value="{preset}" placeholder="{placeholder}" class="regular-text ' . $params['plain_name'] . '" id="{id}" />';
    }
}

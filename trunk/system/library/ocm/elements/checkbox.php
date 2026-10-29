<?php
namespace Extnify\XFee\Ocm\Elements;

defined( 'ABSPATH' ) || exit;

final class Checkbox extends Base {
    public function get( $params ) {
        $params['element'] = $this->getElement( $params );
        return $this->render( $params );
    }
    /* Overwriting parent method and setting default value to 1 */
    public function setVal( $params, $data ) {
        $params = parent::setVal( $params, $data );
        if ( ! isset( $params['value'] ) ) {
            $params['value'] = 1;
        }
        return $params;
    }
    private function getElement( $params ) {
        $checked = $params['value'] == $params['preset'] ? '{checked}' : '';
        return '<label>
                    <input type="checkbox" id="{id}" name="{name}" value="{value}" ' . $checked . ' />&nbsp;{label}
                </label>';
    }
}

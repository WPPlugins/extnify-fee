<?php
namespace Extnify\XFee\Ocm\Elements;

defined( 'ABSPATH' ) || exit;

final class Range extends Base {
    public function get( $params ) {
        $params['element'] = $this->getElement( $params );
        return $this->render( $params );
    }
    /* Overwrite parent method as this is special */
    public function setVal( $params, $data ) {
        $params['preset_start'] = isset( $data[ $params['plain_name'] . '_start' ] ) ? $data[ $params['plain_name'] . '_start' ] : '';
        $params['preset_end']   = isset( $data[ $params['plain_name'] . '_end' ] )   ? $data[ $params['plain_name'] . '_end' ]   : '';
        return $params;
    }
    private function getElement( $params ) {
        if ( $params['type'] == 'time' ) {
            $range = $this->getTime( $params );
        } else if ( $params['type'] == 'date' ) {
            $range = $this->getDate( $params );
        } else {
            $range = $this->getInput( $params );
        }
        $element  = '<div class="ocm-range">';
        $element .= '<span>' . $range['start'] . '</span>';
        $element .= '<span class="ocm-range-sep">&mdash;</span>';
        $element .= '<span>' . $range['end'] . '</span>';
        $element .= '</div>';
        return $element;
    }
    private function getInput( $params ) {
        $start = '<input type="{type}" placeholder="{text_start}" id="{id}_start" name="' . $this->getSymbolicName( $params['name'] . '_start' ) . '" value="' . esc_attr( $params['preset_start'] ) . '" class="regular-text" />';
        $end   = '<input type="{type}" placeholder="{text_end}"   id="{id}_end"   name="' . $this->getSymbolicName( $params['name'] . '_end' )   . '" value="' . esc_attr( $params['preset_end'] )   . '" class="regular-text" />';
        return array( 'start' => $start, 'end' => $end );
    }
    private function getTime( $params ) {
        $start  = '<select id="{id}_start" name="' . $this->getSymbolicName( $params['name'] . '_start' ) . '">';
        $start .= '<option value="">{text_for_all}</option>';
        for ( $i = 0; $i <= 23; $i++ ) {
            $selected = ( (string) $params['preset_start'] === (string) $i ) ? '{selected}' : '';
            $start   .= '<option ' . $selected . ' value="' . $i . '">' . gmdate( 'h:i A', mktime( $i, 0 ) ) . '</option>';
        }
        $start .= '</select>';
        $end    = '<select id="{id}_end" name="' . $this->getSymbolicName( $params['name'] . '_end' ) . '">';
        $end   .= '<option value="">{text_for_all}</option>';
        for ( $i = 0; $i <= 23; $i++ ) {
            $selected = ( (string) $params['preset_end'] === (string) $i ) ? '{selected}' : '';
            $end     .= '<option ' . $selected . ' value="' . $i . '">' . gmdate( 'h:i A', mktime( $i, 0 ) ) . '</option>';
        }
        $end .= '</select>';
        return array( 'start' => $start, 'end' => $end );
    }
    private function getDate( $params ) {
        $start = '<input type="date" name="' . $this->getSymbolicName( $params['name'] . '_start' ) . '" value="' . esc_attr( $params['preset_start'] ) . '" placeholder="{text_start}" class="regular-text" />';
        $end   = '<input type="date" name="' . $this->getSymbolicName( $params['name'] . '_end' )   . '" value="' . esc_attr( $params['preset_end'] )   . '" placeholder="{text_end}"   class="regular-text" />';
        return array( 'start' => $start, 'end' => $end );
    }
}

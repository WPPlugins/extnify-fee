<?php
namespace Extnify\XFee\Ocm\Elements;

defined( 'ABSPATH' ) || exit;

class Base {
    private $params;
    private $total_col;
    private $props;
    public function __construct() {
        $this->params = array();
        $this->total_col = 12;
        $this->props = array( 'element', 'title', 'label', 'name', 'placeholder', 'id', 'type', 'preset', 'value', 'style', 'help', 'help_tag', 'required', 'label_col', 'checked', 'selected', 'visible', 'class', 'attr', 'more', 'rows' );
    }
    private function sanitize() {
        $this->reset();
        $this->params['id'] .= 'ID_POSTFIX';
        if ( ! $this->params['placeholder'] ) {
            $this->params['placeholder'] = $this->params['title'];
        }
        if ( ! is_numeric( $this->params['label_col'] ) ) {
            $this->params['label_col'] = 3;
        }
        if ( ! $this->params['rows'] ) {
            $this->params['rows'] = 6;
        }
        if ( $this->params['class'] ) {
            $this->params['class'] = ' ' . $this->params['class'];
        }
        if ( $this->params['attr'] ) {
            $this->params['attr'] = 'data-ocm="' . esc_attr( $this->params['attr'] ) . '"';
        }
        if ( $this->params['more'] ) {
            // "Help" link + a collapsible panel holding the more text (toggled by JS).
            $this->params['more'] = '<p class="description ocm-more"><a href="#" class="ocm-more-toggle" rel="' . esc_attr( $this->params['plain_name'] ) . '">{text_help}</a></p>'
                . '<div class="ocm-more-container" style="display:none;">' . wp_kses_post( $this->params['more'] ) . '</div>';
        }
        // Help renders as an OpenCart-style "?" tooltip next to the label (see
        // getRow), not as a description line below the field. The bubble is a DOM
        // element, so formatting tags in the help text render (OpenCart does the
        // same via Bootstrap's data-bs-html tooltip). wp_kses_post is the WP
        // equivalent of Bootstrap's tooltip allowlist — it permits <b>, <br>,
        // <i>, <a>, lists, etc. while stripping anything unsafe.
        $this->params['help']     = $this->params['help'] ? wp_kses_post( $this->params['help'] ) : '';
        $this->params['help_tag'] = '';
        $this->params['name']     = $this->getSymbolicName( $this->params['name'] );
        $this->params['required'] = $this->params['required'] ? ' form-required' : '';
        $this->params['checked']  = 'checked="checked"';
        $this->params['selected'] = 'selected="selected"';
        if ( $this->params['visible'] ) {
            $this->params['visible'] = ' ocm-visible';
        }
    }
    private function reset() {
        foreach ( $this->props as $keyword ) {
            if ( ! isset( $this->params[ $keyword ] ) ) {
                $this->params[ $keyword ] = '';
            }
        }
    }
    public function getSymbolicName( $name ) {
        return preg_replace( '/(^|\[|$)/', '!!$1', $name, 2 );
    }
    public function setVal( $params, $data ) {
        if ( ! isset( $params['preset'] ) ) {
            $params['preset'] = isset( $data[ $params['plain_name'] ] ) ? $data[ $params['plain_name'] ] : '';
            if ( is_array( $params['preset'] ) && isset( $params['keys'] ) && is_array( $params['keys'] ) ) {
                $params['preset'] = $this->getValIn( $params['name'], $params['preset'], $params['keys'] );
            }
        }
        return $params;
    }
    public function getValIn( $name, $value, $keys ) {
        $max = count( $keys ) - 1;
        for ( $i = 0; $i <= $max; $i++ ) {
            $key   = $keys[ $i ];
            $value = isset( $value[ $key ] ) ? $value[ $key ] : ( $i === $max ? '' : array() );
        }
        return $value;
    }
    public function getRow() {
        $row  = '<tr class="ocm-field-row{required}{class}{visible}" {attr}>';
        $row .= '<th scope="row"><span class="ocm-th-inner"><label for="{id}" {style}>{title}</label>';
        if ( $this->params['help'] ) {
            $row .= '<span class="ocm-tip" tabindex="0"><span class="ocm-tip-bubble">{help}</span></span>';
        }
        $row .= '</span></th>';
        $row .= '<td>{element}{help_tag}{more}</td>';
        $row .= '</tr>';
        return $row;
    }
    public function render( $params ) {
        $this->params = $params;
        $this->sanitize();
        $markup      = ( isset( $params['row'] ) && $params['row'] ) ? $params['row'] : $this->getRow();

        // Escape values right before output, per context. Attribute values
        // (saved input values, placeholders) use esc_attr(); visible text
        // (labels/titles) uses esc_html(). Pre-built markup props ({element},
        // {help}, {more}, {attr}, …) are already escaped in sanitize() and the
        // per-option values inside each element are escaped in getElement(), so
        // they are intentionally left untouched here.
        foreach ( array( 'placeholder', 'preset', 'value' ) as $ocm_attr_prop ) {
            if ( isset( $this->params[ $ocm_attr_prop ] ) && ! is_array( $this->params[ $ocm_attr_prop ] ) ) {
                $this->params[ $ocm_attr_prop ] = esc_attr( $this->params[ $ocm_attr_prop ] );
            }
        }
        foreach ( array( 'title', 'label' ) as $ocm_text_prop ) {
            if ( isset( $this->params[ $ocm_text_prop ] ) && ! is_array( $this->params[ $ocm_text_prop ] ) ) {
                $this->params[ $ocm_text_prop ] = esc_html( $this->params[ $ocm_text_prop ] );
            }
        }

        $placeholder = array();
        $replacer    = array();
        foreach ( $this->props as $attr ) {
            if ( is_array( $this->params[ $attr ] ) ) {
                continue;
            }
            $placeholder[] = '{' . $attr . '}';
            $replacer[]    = $this->params[ $attr ];
        }
        return str_replace( $placeholder, $replacer, $markup );
    }
}

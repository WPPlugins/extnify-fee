<?php
namespace Extnify\XFee\Ocm;

defined( 'ABSPATH' ) || exit;

final class Form {
    private $langs;
    private $values;
    private $options;
    private $params;
    private $basename;
    private $basenameType;
    private $id;
    private $preset;       // null = auto-load from get_option( $basename )
    private $bare;
    private $input;
    private $textarea;
    private $select;
    private $checkbox;
    private $checkrow;
    private $checkgroup;
    private $radio;
    private $radiorow;
    private $range;
    private $datetime;
    private $inputgroup;
    private $image;
    private $autofill;
    private $lang_in_elems = array(
        'text_for_all',
        'text_checked_all',
        'text_unchecked_all',
        'text_checked_show',
        'text_free_search',
        'text_batch_select',
        'text_remove_all',
        'text_start',
        'text_end',
        'text_help',
        'text_ocm_inclusive',
        'text_ocm_exclusive',
        'text_ocm_mode'
    );
    /* Default English labels for the framework strings above. A plugin's language
       file may override any of these; otherwise these are used, so shared element
       buttons (Check All / Uncheck All / …) never render blank. */
    private $lang_defaults = array(
        'text_for_all'       => 'For Any',
        'text_checked_all'   => 'Check All',
        'text_unchecked_all' => 'Uncheck All',
        'text_checked_show'  => 'Show Selected',
        'text_free_search'   => 'Type to search…',
        'text_batch_select'  => 'Batch Selection',
        'text_remove_all'    => 'Remove All',
        'text_start'         => 'Start',
        'text_end'           => 'End',
        'text_help'          => 'Help',
        'text_ocm_inclusive' => 'Inclusive',
        'text_ocm_exclusive' => 'Exclusive',
        'text_ocm_mode'      => 'Mode:',
    );
    public function __construct() {
        $this->langs        = array();
        $this->values       = array();
        $this->options      = array();
        $this->params       = array();
        $this->basename     = '';
        $this->basenameType = 'array';
        $this->id           = '';
        $this->preset       = null;

        $this->bare       = new Elements\Bare();
        $this->input      = new Elements\Input();
        $this->textarea   = new Elements\Textarea();
        $this->select     = new Elements\Select();
        $this->checkbox   = new Elements\Checkbox();
        $this->checkrow   = new Elements\Checkrow();
        $this->checkgroup = new Elements\Checkgroup();
        $this->radio      = new Elements\Radio();
        $this->radiorow   = new Elements\Radiorow();
        $this->range      = new Elements\Range();
        $this->datetime   = new Elements\Datetime();
        $this->inputgroup = new Elements\Inputgroup();
        $this->image      = new Elements\Image();
        $this->autofill   = new Elements\Autofill();
    }
    public function setParam( $key, $value ) {
        $this->params[ $key ] = $value;
    }
    public function setBasename( $basename, $type = 'array' ) {
        $this->basename     = $basename;
        $this->basenameType = $type;
        return $this;
    }
    public function setLangs( $langs ) {
        $this->langs = $langs;
        return $this;
    }
    public function setPreset( $preset ) {
        $this->preset = $preset;
        return $this;
    }
    public function setIDPostfix( $postfix ) {
        $this->id = $postfix;
        return $this;
    }
    public function setOptions( $options ) {
        $this->options = $options;
        return $this;
    }
    public function getOptions( $options, $id_key ) {
        $return = array();
        if ( ! is_array( $options ) ) {
            return $return;
        }
        foreach ( $options as $key => $option ) {
            $name     = $id_key == 'none' ? $option : ( isset( $option['name'] ) ? $option['name'] : ( isset( $option['label'] ) ? $option['label'] : $option['title'] ) );
            $return[] = array(
                'value' => $id_key == 'none' ? $key : $option[ $id_key ],
                'name'  => $name
            );
        }
        return $return;
    }
    public function getFrom( $array ) {
        $return = '';
        foreach ( $array as $type => $params ) {
            $return .= $this->get( $type, $params );
        }
        return $return;
    }
    public function get( $type, $params ) {
        if ( ! is_array( $params ) ) {
            $params = array( 'name' => $params );
        }
        $params = $this->preRender( $type, $params );
        $return = $this->{$type}->get( $params );
        return $this->postRender( $return );
    }
    private function getData() {
        if ( null !== $this->preset ) {
            return $this->preset;
        }
        return (array) get_option( $this->basename, array() );
    }
    private function preRender( $type, $params ) {
        $plain_name = preg_replace( '/\[\w*\]/', '', $params['name'] );
        $params['plain_name'] = ( $this->basenameType == 'prefix' ? $this->basename : '' ) . $plain_name;
        if ( preg_match_all( '/\[(\w+)\]/', $params['name'], $matches, PREG_SET_ORDER ) ) {
            $keys = array();
            for ( $i = 0; $i < count( $matches ); $i++ ) {
                $key    = $matches[ $i ][1];
                $keys[] = $key;
                if ( ! is_numeric( $key ) ) {
                    $plain_name .= '_' . $key;
                }
            }
            $params['keys'] = $keys;
        }

        $title_key       = 'entry_' . $plain_name;
        $help_key        = 'help_' . $plain_name;
        $more_key        = 'more_' . $plain_name;
        $placeholder_key = 'placeholder_' . $plain_name;

        if ( ! isset( $params['title'] ) ) {
            $params['title'] = isset( $this->langs[ $title_key ] ) ? $this->langs[ $title_key ] : '';
        }
        if ( ! isset( $params['help'] ) && isset( $this->langs[ $help_key ] ) ) {
            $params['help'] = $this->langs[ $help_key ];
        }
        if ( isset( $this->langs[ $more_key ] ) ) {
            $params['more'] = $this->langs[ $more_key ];
        }
        if ( isset( $this->langs[ $placeholder_key ] ) ) {
            $params['placeholder'] = $this->langs[ $placeholder_key ];
        }
        if ( ! isset( $params['all'] ) ) {
            $params['all'] = true;
        }
        if ( ! isset( $params['options'] ) || ! is_array( $params['options'] ) ) {
            $params['options'] = isset( $this->options[ $plain_name ] ) ? $this->options[ $plain_name ] : array();
        }
        if ( ! isset( $params['type'] ) ) {
            $params['type'] = 'text';
        }
        if ( $type == 'bare' ) {
            $params['preset'] = '';
        }
        if ( ! isset( $params['id'] ) ) {
            $params['id'] = $plain_name;
        }
        foreach ( $this->params as $key => $value ) {
            if ( ! isset( $params[ $key ] ) ) {
                $params[ $key ] = $value;
            }
        }
        $params = $this->{$type}->setVal( $params, $this->getData() );
        return $params;
    }
    private function postRender( $return ) {
        $placeholder = array();
        $replacer    = array();
        foreach ( $this->lang_in_elems as $key ) {
            $placeholder[] = '{' . $key . '}';
            if ( isset( $this->langs[ $key ] ) && '' !== $this->langs[ $key ] ) {
                $replacer[] = $this->langs[ $key ];
            } elseif ( isset( $this->lang_defaults[ $key ] ) ) {
                $replacer[] = $this->lang_defaults[ $key ];
            } else {
                $replacer[] = '';
            }
        }
        $return = str_replace( $placeholder, $replacer, $return );

        if ( $this->basenameType == 'array' ) {
            $return = preg_replace( '/!!(\w+)!!/', $this->basename . '[$1]', $return );
        } else {
            $return = preg_replace( '/!!(\w+)!!/', $this->basename . '$1', $return );
        }
        $return = str_replace( 'ID_POSTFIX', $this->id, $return );
        // reset local params
        $this->params = array();
        return $return;
    }
}

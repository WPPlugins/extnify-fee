<?php
namespace Extnify\Fee\Ui\Elements;

defined( 'ABSPATH' ) || exit;

final class Bare extends Base {
    /* Provide element keyword via params */
    public function get( $params ) {
        return $this->render( $params );
    }
}

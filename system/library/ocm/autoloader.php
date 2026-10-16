<?php
namespace Extnify\XFee\Ocm;

defined( 'ABSPATH' ) || exit;

// PSR-style autoloader for the OCM library (mirrors OpenCart 4: PascalCase class
// names, lowercase files). The namespace above is STAMPED per-plugin at build
// (Extnify\XFee\Ocm → Extnify\XFee\Ocm), so each plugin's OCM classes are uniquely
// named and two active Extnify plugins can never collide.
spl_autoload_register( function ( $class ) {
	$prefix = __NAMESPACE__ . '\\';
	if ( strncmp( $class, $prefix, strlen( $prefix ) ) !== 0 ) {
		return; // not one of ours
	}
	// "Extnify\XFee\Ocm\Elements\Base" → "elements/base.php"  (OC4-style: lowercased)
	$relative = substr( $class, strlen( $prefix ) );
	$file     = __DIR__ . '/' . strtolower( str_replace( '\\', '/', $relative ) ) . '.php';
	if ( is_file( $file ) ) {
		require $file;
	}
} );

// The Woo helpers trait is a global (plugin-prefixed) trait, not part of the OCM
// namespace, so it is loaded directly rather than autoloaded.
require_once __DIR__ . '/../../framework/traits/woo-helpers.php';

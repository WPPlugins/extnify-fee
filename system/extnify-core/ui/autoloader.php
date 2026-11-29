<?php
namespace Extnify\Fee\Ui;

defined( 'ABSPATH' ) || exit;

// PSR-style autoloader for the UI library (mirrors OpenCart 4: PascalCase class
// names, lowercase files). The namespace above is STAMPED per-plugin at build
// (Extnify\Fee\Ui → Extnify\ShippingPro\Ui), so each plugin's UI classes are
// uniquely named and two active Extnify plugins can never collide.
//
// Canonical copy: shared-resources/extnify-core/ui/autoloader.php — injected at
// build (and symlinked by `wpship link`) into each plugin's system/extnify-core/ui/.
//
// This file ONLY registers the UI class autoloader. Which framework traits a
// plugin loads (woo-helpers / ajax-search / import-export) is plugin-specific
// wiring and lives in that plugin's bootstrap.php, not here.
spl_autoload_register( function ( $class ) {
	$prefix = __NAMESPACE__ . '\\';
	if ( strncmp( $class, $prefix, strlen( $prefix ) ) !== 0 ) {
		return; // not one of ours
	}
	// "Extnify\ShippingPro\Ui\Elements\Base" → "elements/base.php"  (OC4-style: lowercased)
	$relative = substr( $class, strlen( $prefix ) );
	$file     = __DIR__ . '/' . strtolower( str_replace( '\\', '/', $relative ) ) . '.php';
	if ( is_file( $file ) ) {
		require $file;
	}
} );

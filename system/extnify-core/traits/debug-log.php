<?php
/**
 * Shared admin debug-log helper (all Extnify plugins).
 *
 * - debug_enabled(): reads the plugin's settings option (debug_option_key) → the
 *   "Debugging" toggle. Memoized so the option is read once per request.
 * - log(): appends one entry to a capped transient (debug_log_key), only when enabled.
 *   Stored in the database (a transient), never written to a file.
 *
 * Each host supplies its two per-plugin keys via debug_option_key() / debug_log_key()
 * (the shipping-keys.php pattern), so one copy serves every plugin.
 *
 * Canonical copy: shared-resources/extnify-core/traits/debug-log.php
 * Injected at build into each plugin's system/extnify-core/traits/.
 * Guarded so co-active plugins can both load it.
 */
defined( 'ABSPATH' ) || exit;

if ( ! trait_exists( 'Extnify_Debug_Log' ) ) :

trait Extnify_Debug_Log {

	// The host class declares its own `$debug` property initialised to null
	// (memoization cache). We don't declare it here to avoid a trait/class
	// property conflict.

	/** Settings option holding the `debug` toggle, e.g. 'extnify_fee'. */
	abstract protected function debug_option_key(): string;

	/** Transient holding the log entries, e.g. 'extnify_fee_debug_log'. */
	abstract protected function debug_log_key(): string;

	/** Whether the global Debugging setting is on (read once per request). */
	protected function debug_enabled(): bool {
		if ( null === $this->debug ) {
			$s           = (array) get_option( $this->debug_option_key(), array() );
			$this->debug = isset( $s['debug'] ) && '1' === (string) $s['debug'];
		}
		return $this->debug;
	}

	/** Append one entry to the debug log — only when Debugging is enabled. */
	protected function log( string $level, string $message ): void {
		if ( ! $this->debug_enabled() ) {
			return;
		}
		$key     = $this->debug_log_key();
		$entries = get_transient( $key );
		if ( ! is_array( $entries ) ) {
			$entries = array();
		}
		$entries[] = array(
			'time'    => current_time( 'H:i:s' ),
			'level'   => strtolower( $level ),
			'message' => $message,
		);
		if ( count( $entries ) > 300 ) {
			$entries = array_slice( $entries, -300 );
		}
		set_transient( $key, $entries, WEEK_IN_SECONDS );
	}
}

endif;

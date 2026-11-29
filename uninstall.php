<?php
/**
 * Runs when Extnify Fee Rules is deleted (not on deactivation).
 *
 * Free and Pro ship under the SAME slug + main file, so they can never be installed
 * side-by-side — installing one replaces the other in place (a file replace does NOT
 * run uninstall). Reaching here therefore means the user is fully deleting the plugin,
 * so the shared table + settings are removed.
 */

defined( 'WP_UNINSTALL_PLUGIN' ) || exit;

// The debug log is transient (ephemeral) data — always clear it.
delete_transient( 'extnify_fee_debug_log' );

delete_option( 'extnify_fee' );
// Drop the stored schema version so a later reinstall recreates the table.
delete_option( 'extnify_fee_db_version' );
require_once plugin_dir_path( __FILE__ ) . 'admin/model.php';
Extnify_Fee_Model::drop_table();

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
delete_transient( 'x_feepro_debug_log' );

delete_option( 'x_feepro' );
require_once plugin_dir_path( __FILE__ ) . 'admin/model.php';
XFee_Model::drop_table();

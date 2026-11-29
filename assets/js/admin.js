/**
 * Extnify Fee Rules — Admin JS
 * Requires: jQuery, jquery-ui-sortable
 */
jQuery( function ( $ ) {
    'use strict';

    var ext    = window.extnifyFeeAdmin || {};
    var ajax   = ext.ajaxUrl || '';
    var nonce  = ext.nonce   || '';
    var i18n   = ext.i18n   || {};
    var actionPrefix = ext.prefix || 'ext_';

    // ── Helpers ───────────────────────────────────────────────────────────────

    function csrfPost( data ) {
        data.nonce = nonce;
        return $.post( ajax, data );
    }

    function sidebarItemActive( $el ) {
        $( '.ext-sidebar-item' ).removeClass( 'ext-nav-active' );
        $el.addClass( 'ext-nav-active' );
    }

    // ── Drag-to-reorder shipping methods ──────────────────────────────────────
    if ( $.fn.sortable ) {
        $( '#ext-method-list' ).sortable({
            items:       '> .ext-method-item',
            axis:        'y',
            cursor:      'move',
            placeholder: 'ext-method-item ext-sort-placeholder',
            forcePlaceholderSize: true,
            tolerance:   'pointer',
            update: function () {
                var order = $( '#ext-method-list > .ext-method-item' ).map( function () {
                    return $( this ).data( 'method-id' );
                }).get();
                csrfPost({ action: actionPrefix + 'reorder_methods', order: order });
            }
        });
    }

    // ── Sidebar navigation ────────────────────────────────────────────────────

    // Global Settings trigger
    $( document ).on( 'click', '.ext-gs-trigger', function () {
        sidebarItemActive( $( this ) );
        $( '#ext-method-panel' ).hide();
        $( '#ext-global-panel' ).show().addClass( 'active' );
        $( '#ext-global-tabs .nav-tab:first' ).trigger( 'click' );
    });

    // Method item click → AJAX load
    $( document ).on( 'click', '.ext-method-item', function () {
        var $item = $( this );
        var id    = $item.data( 'method-id' );
        sidebarItemActive( $item );
        loadMethod( id );
    });

    // Multi-pane: each opened method is kept in the DOM as its own pane so edits
    // survive switching. Re-opening shows the existing pane; first open lazy-loads.
    function loadMethod( id ) {
        var $loading = $( '#ext-method-loading' );
        var $content = $( '#ext-method-content' );
        var key      = ( id === '' || id === undefined || id === null ) ? '' : String( id );

        $( '#ext-global-panel' ).removeClass( 'active' ).hide();
        $( '#ext-method-panel' ).show();

        // Already-loaded existing method → just reveal its pane (keeps its edits).
        if ( key !== '' ) {
            var $existing = $content.find( '.ext-method-pane[data-method-id="' + key + '"]' );
            if ( $existing.length ) { showPane( $existing ); return; }
        }

        $loading.show();
        $content.find( '.ext-method-pane' ).hide();

        csrfPost({ action: actionPrefix + 'load_method', method_id: id })
            .done( function ( resp ) {
                $loading.hide();
                if ( resp.success ) {
                    var $pane = $( '<div class="ext-method-pane"></div>' )
                        .attr( 'data-method-id', key )
                        .html( resp.data.html );
                    $content.append( $pane );
                    showPane( $pane );
                    initMethodPanel( $pane, id );
                } else {
                    $loading.hide();
                    $content.append( '<div class="ext-method-pane"><p class="ext-error">' + ( i18n.loadError || 'Error loading method.' ) + '</p></div>' );
                }
            })
            .fail( function () { $loading.hide(); });
    }

    function showPane( $pane ) {
        $( '#ext-method-content .ext-method-pane' ).hide();
        $pane.show();
    }

    function initMethodPanel( $ctx, methodId ) {
        $ctx.find( '.ext-mtab-nav .nav-tab' ).first().trigger( 'click' );
        updateRateDeps( $ctx );
        updateGroupDep( $ctx );
        updateAllDepCheckboxes( $ctx );
        updateProductRuleDeps( $ctx );
        initCombos( $ctx );
        var $form = $ctx.find( '.ext-method-form' );
        filterZonesByCountries( $form );
        updateCustomZoneRowVisibility( $form );
        // Pre-select cz-country to match the first country that has saved zones
        var firstCC = '';
        $form.find( 'tr.ext-zone-row .ocm-checkgroup-checkbox input[type="checkbox"]:checked' ).each( function () {
            var cc = $( this ).val().split( ':' )[0];
            if ( cc ) { firstCC = cc; return false; }
        });
        if ( firstCC ) {
            $form.find( '.ext-cz-country' ).val( firstCC );
        }
        czInitTags( $form );
    }

    // Append a method item to the sidebar list (DOM only). Used for unsaved
    // placeholders (Add New) and freshly-copied methods.
    function addMethodSidebarItem( id, label, enabled ) {
        var $list = $( '#ext-method-list' );
        $list.find( '.ext-sidebar-empty' ).remove();
        var statusClass = enabled ? 'ext-method-active' : 'ext-method-inactive';
        var $item = $( '<div class="ext-sidebar-item ext-method-item">'
            + '<span class="ext-method-label"></span>'
            + '<span class="ext-method-status-dot"></span>'
            + '</div>' )
            .attr( 'data-method-id', id )
            .addClass( statusClass );
        $item.find( '.ext-method-label' ).text( label );
        $item.find( '.ext-method-status-dot' ).text( enabled ? 'Enabled' : 'Disabled' );
        $list.append( $item );
        return $item;
    }

    // Load a blank method form into a new pane keyed by a temporary id. The
    // method is NOT persisted until the user clicks Save / Save All.
    function loadNewMethodPane( tempId, label, seq ) {
        var $loading = $( '#ext-method-loading' );
        var $content = $( '#ext-method-content' );
        $( '#ext-global-panel' ).removeClass( 'active' ).hide();
        $( '#ext-method-panel' ).show();
        $loading.show();
        $content.find( '.ext-method-pane' ).hide();

        csrfPost({ action: actionPrefix + 'load_method', method_id: '', postfix: tempId })
            .done( function ( resp ) {
                $loading.hide();
                if ( resp.success ) {
                    var $pane = $( '<div class="ext-method-pane"></div>' )
                        .attr( 'data-method-id', tempId )
                        .html( resp.data.html );
                    $content.append( $pane );
                    showPane( $pane );
                    initMethodPanel( $pane, '' );
                    // Seed the admin name with the default label so the sidebar
                    // and the persisted record agree ("Untitled Method N").
                    $pane.find( '[name="extnify_fee[display]"]' ).val( label );
                    // Give the customer-facing Method Title a matching number too.
                    if ( seq ) {
                        $pane.find( '[name="extnify_fee[name]"]' ).val( 'Fee Title ' + seq );
                    }
                } else {
                    $content.append( '<div class="ext-method-pane"><p class="ext-error">' + ( i18n.loadError || 'Error loading method.' ) + '</p></div>' );
                }
            })
            .fail( function () { $loading.hide(); });
    }

    // ── Add New Method ────────────────────────────────────────────────────────
    // Shows the method in the left list immediately (DOM only, default name
    // "Untitled Method N", status Enabled). It's only written to the DB once the
    // user clicks Save Method / Save All; until then a refresh discards it.

    var newMethodSeq = 0;
    $( document ).on( 'click', '#ext-add-method-btn', function () {
        newMethodSeq++;
        var tempId = 'new-' + newMethodSeq + '-' + Date.now();
        var label  = 'Untitled Method ' + newMethodSeq;
        var $item  = addMethodSidebarItem( tempId, label, true );
        sidebarItemActive( $item );
        loadNewMethodPane( tempId, label, newMethodSeq );
    });

    // ── Top toolbar: Save All ──────────────────────────────────────────────────
    // Saves every loaded (opened/edited) method sequentially, then submits the
    // global settings form — which reloads the page and shows the "Saved" toast.
    // (Mirrors OpenCart: global + all loaded methods; unopened methods untouched.)

    $( document ).on( 'click', '.ext-toolbar-save', function () {
        $( this ).prop( 'disabled', true );
        var queue = $( '#ext-method-content .ext-method-pane .ext-method-form' ).toArray();

        ( function next() {
            if ( ! queue.length ) {
                $( '#ext-global-form' ).trigger( 'submit' );
                return;
            }
            var $form  = $( queue.shift() );
            var $pane  = $form.closest( '.ext-method-pane' );
            var paneId = $pane.attr( 'data-method-id' );
            $.post( ajax, $form.serialize() + '&action=' + actionPrefix + 'save_method&nonce=' + encodeURIComponent( nonce ) )
                .done( function ( resp ) {
                    if ( resp && resp.success ) {
                        updateSidebarItem( $form, paneId, resp.data.id, resp.data.display );
                        $form.find( '[name="ext_method_id"]' ).val( resp.data.id );
                        $pane.attr( 'data-method-id', resp.data.id );
                    }
                })
                .always( next );
        } )();
    });

    // ── Save method ───────────────────────────────────────────────────────────

    $( document ).on( 'click', '.ext-method-save', function () {
        var $btn   = $( this );
        var $form  = $btn.closest( '.ext-method-form' );
        var $pane  = $form.closest( '.ext-method-pane' );
        var paneId = $pane.attr( 'data-method-id' );

        $btn.prop( 'disabled', true );

        $.post( ajax, $form.serialize() + '&action=' + actionPrefix + 'save_method&nonce=' + encodeURIComponent( nonce ) )
            .done( function ( resp ) {
                $btn.prop( 'disabled', false );
                if ( resp.success ) {
                    updateSidebarItem( $form, paneId, resp.data.id, resp.data.display );
                    // Update hidden ID + pane id for subsequent saves.
                    $form.find( '[name="ext_method_id"]' ).val( resp.data.id );
                    $pane.attr( 'data-method-id', resp.data.id );
                    showToast( i18n.methodSaved || 'Method saved.', 'success', 'method' );
                } else {
                    showToast( i18n.saveError || 'Error saving method.', 'error', 'method' );
                }
            })
            .fail( function () {
                $btn.prop( 'disabled', false );
                showToast( i18n.saveError || 'Error saving method.', 'error', 'method' );
            });
    });

    // Reflect a saved method in the sidebar. Finds the existing item by its
    // current id (a "new-…" placeholder for unsaved methods, or the real id for
    // existing ones) and updates it in place — re-keying the placeholder to the
    // real DB id. Falls back to creating an item if none is found.
    function updateSidebarItem( $form, oldId, newId, display ) {
        var status      = $form.find( '[name="extnify_fee[status]"]' ).val();
        var isActive    = status === '1';
        var statusClass = isActive ? 'ext-method-active' : 'ext-method-inactive';
        var badgeText   = isActive ? 'Enabled' : 'Disabled';

        var $item = $( '#ext-method-list .ext-method-item[data-method-id="' + oldId + '"]' );
        if ( ! $item.length ) {
            $item = addMethodSidebarItem( newId, display, isActive );
        }
        $item.attr( 'data-method-id', newId )
             .removeClass( 'ext-method-active ext-method-inactive' )
             .addClass( statusClass );
        $item.find( '.ext-method-label' ).text( display );
        $item.find( '.ext-method-status-dot' ).text( badgeText );
    }

    // ── Live sidebar label: reflect the Admin Name as you type ─────────────────
    $( document ).on( 'input', '.ext-method-form [name="extnify_fee[display]"]', function () {
        var val = $( this ).val();
        if ( ! val.trim() ) return;   // don't blank the sidebar item
        var id = $( this ).closest( '.ext-method-pane' ).attr( 'data-method-id' );
        $( '#ext-method-list .ext-method-item[data-method-id="' + id + '"] .ext-method-label' ).text( val );
    });

    // ── Live sidebar status: reflect the Status select as you change it ────────
    $( document ).on( 'change', '.ext-method-form [name="extnify_fee[status]"]', function () {
        var isActive = $( this ).val() === '1';
        var id    = $( this ).closest( '.ext-method-pane' ).attr( 'data-method-id' );
        var $item = $( '#ext-method-list .ext-method-item[data-method-id="' + id + '"]' );
        $item.removeClass( 'ext-method-active ext-method-inactive' )
             .addClass( isActive ? 'ext-method-active' : 'ext-method-inactive' );
        $item.find( '.ext-method-status-dot' ).text( isActive ? 'Enabled' : 'Disabled' );
    });

    // ── Delete method ─────────────────────────────────────────────────────────

    $( document ).on( 'click', '.ext-method-delete', function () {
        if ( ! window.confirm( i18n.confirmDelete || 'Remove this method?' ) ) return;
        var $form  = $( this ).closest( '.ext-method-form' );
        var $pane  = $form.closest( '.ext-method-pane' );
        var paneId = $pane.attr( 'data-method-id' );
        var realId = $form.find( '[name="ext_method_id"]' ).val();

        var removeFromDom = function () {
            $pane.remove();
            $( '#ext-method-list .ext-method-item[data-method-id="' + paneId + '"]' ).remove();
            $( '#ext-method-panel' ).hide();
            $( '#ext-global-panel' ).show().addClass( 'active' );
            $( '.ext-gs-trigger' ).addClass( 'ext-nav-active' );
            if ( ! $( '#ext-method-list .ext-method-item' ).length ) {
                $( '#ext-method-list' ).html( '<div class="ext-sidebar-empty">No methods yet.</div>' );
            }
        };

        // Unsaved placeholder (never written to the DB) → just drop it.
        if ( ! realId ) { removeFromDom(); return; }

        csrfPost({ action: actionPrefix + 'delete_method', method_id: realId })
            .done( function ( resp ) {
                if ( resp && resp.success ) {
                    removeFromDom();
                    showToast( i18n.methodDeleted || 'Method deleted.', 'success', 'method' );
                } else {
                    showToast( ( resp && resp.data && resp.data.message ) || i18n.deleteError || 'Could not delete method.', 'error', 'method' );
                }
            } )
            .fail( function () {
                showToast( i18n.deleteError || 'Could not delete method.', 'error', 'method' );
            } );
    });

    // ── Copy method ───────────────────────────────────────────────────────────

    $( document ).on( 'click', '.ext-method-copy', function () {
        var $form = $( this ).closest( '.ext-method-form' );
        var id    = $form.find( '[name="ext_method_id"]' ).val();
        csrfPost({ action: actionPrefix + 'copy_method', method_id: id })
            .done( function ( resp ) {
                if ( resp.success ) {
                    var enabled = $form.find( '[name="extnify_fee[status]"]' ).val() === '1';
                    var $item   = addMethodSidebarItem( resp.data.id, resp.data.display, enabled );
                    sidebarItemActive( $item );
                    loadMethod( resp.data.id );
                }
            });
    });

    $( document ).on( 'click', '.ext-clear-cache', function () {
        var $btn = $( this ).prop( 'disabled', true );
        csrfPost({ action: actionPrefix + 'clear_cache' })
            .done( function ( resp ) {
                $btn.prop( 'disabled', false );
                if ( resp.success ) {
                    showToast( ( resp.data && resp.data.message ) || 'Cache cleared.', 'success' );
                } else {
                    showToast( ( resp.data && resp.data.message ) || 'Failed.', 'error' );
                }
            })
            .fail( function () {
                $btn.prop( 'disabled', false );
                showToast( 'Failed to clear cache.', 'error' );
            });
    });

    // ── Global settings sub-tabs ──────────────────────────────────────────────

    $( document ).on( 'click', '#ext-global-tabs .nav-tab', function ( e ) {
        e.preventDefault();
        var $tab = $( this );
        var slug = $tab.data( 'tab' );
        $( '#ext-global-tabs .nav-tab' ).removeClass( 'nav-tab-active' );
        $tab.addClass( 'nav-tab-active' );
        $( '.ext-subtab-pane' ).removeClass( 'active' ).hide();
        $( '#ext-subtab-' + slug ).addClass( 'active' ).show();
    });

    // Show first global sub-tab on load, or restore tab from redirect param
    var $globalPanel = $( '#ext-global-panel' );
    var activeTab    = $globalPanel.data( 'active-tab' );
    if ( activeTab ) {
        var $targetTab = $( '#ext-global-tabs .nav-tab[data-tab="' + activeTab + '"]' );
        if ( $targetTab.length ) {
            $targetTab.trigger( 'click' );
        } else {
            $( '#ext-global-tabs .nav-tab:first' ).trigger( 'click' );
        }
    } else {
        $( '#ext-global-tabs .nav-tab:first' ).trigger( 'click' );
    }

    // Initialise the global "No. of methods to show" visibility from the saved
    // "Group in groups" mode (only shown for Highest/Lowest).
    updateGroupDep( $globalPanel );

    // ── Method sub-tabs ───────────────────────────────────────────────────────

    $( document ).on( 'click', '.ext-mtab-nav .nav-tab', function ( e ) {
        e.preventDefault();
        var $tab = $( this );
        var slug = $tab.data( 'tab' );
        $tab.closest( '.ext-mtab-nav' ).find( '.nav-tab' ).removeClass( 'nav-tab-active' );
        $tab.addClass( 'nav-tab-active' );
        var $form  = $tab.closest( '.ext-method-form' );
        $form.find( '.ext-mtab-pane' ).removeClass( 'active' ).hide();
        // Scope to this form so multiple method panes can't resolve to the
        // wrong pane (ids are unique now, but this stays correct regardless).
        $form.find( '[id="ext-mtab-' + slug + '"]' ).addClass( 'active' ).show();
    });

    // ── Rate-type dependency logic ────────────────────────────────────────────

    $( document ).on( 'change', '[name^="extnify_fee"][name$="[rate_type]"]', function () {
        updateRateDeps( $( this ).closest( '.ext-method-form' ) );
    });

    function updateRateDeps( $ctx ) {
        var rateType = $ctx.find( '[name$="[rate_type]"]' ).val();
        if ( ! rateType ) return;
        $ctx.find( '.ext-dep.rate_type' ).each( function () {
            var $el      = $( this ).closest( 'tr' );
            var classes  = $( this ).attr( 'class' ).split( /\s+/ );
            var visible  = classes.indexOf( rateType ) !== -1;
            $el.toggle( visible );
        });
        // Swap the cost-table column set for Per Product Cost mode (Name +
        // Unit Block Type) vs range-based modes (Start/End/Partial).
        var isProduct = rateType === 'product';
        $ctx.find( '.ext-range-container' )
            .toggleClass( 'ext-range-product', isProduct )
            .toggleClass( 'ext-range-normal', ! isProduct );
    }

    // ── Product Browser modal (Per Product Cost cost table) ───────────────────
    var pbTargetTable = null;   // the cost-table <tbody> that "Add New" opened for

    function openProductBrowser( $tbody ) {
        pbTargetTable = $tbody;
        var $modal = $( '#ext-prodbrowser' );
        $modal.find( '.ext-pb-keyword' ).val( '' );
        $modal.find( '.ext-pb-check-all' ).prop( 'checked', false );
        $modal.show();
        $modal.find( '.ext-pb-keyword' ).trigger( 'focus' );
        pbSearch( '' );
    }
    function closeProductBrowser() {
        $( '#ext-prodbrowser' ).hide();
        pbTargetTable = null;
    }

    function pbSearch( term ) {
        var $body = $( '#ext-prodbrowser .ext-pb-body' );
        $body.html( '<tr><td colspan="4" class="ext-pb-msg">Loading…</td></tr>' );
        $.get( ajax, { action: actionPrefix + 'browse_products', nonce: nonce, term: term } )
            .done( function ( resp ) {
                if ( ! resp || ! resp.success || ! resp.data.length ) {
                    $body.html( '<tr><td colspan="4" class="ext-pb-msg">No products found.</td></tr>' );
                    return;
                }
                var html = '';
                $.each( resp.data, function ( i, p ) {
                    html += '<tr><td class="ext-pb-check"><input type="checkbox" class="ext-pb-row" data-id="' + escAttr( String( p.id ) ) + '" data-name="' + escAttr( p.name ) + '" /></td>'
                          + '<td>' + escHtml( String( p.id ) ) + '</td>'
                          + '<td>' + escHtml( p.name ) + '</td>'
                          + '<td>' + escHtml( p.price ) + '</td></tr>';
                });
                $body.html( html );
            })
            .fail( function () { $body.html( '<tr><td colspan="4" class="ext-pb-msg">Search failed.</td></tr>' ); });
    }

    $( document ).on( 'click', '.ext-pb-search-btn', function () {
        pbSearch( $( '#ext-prodbrowser .ext-pb-keyword' ).val().trim() );
    });
    $( document ).on( 'keydown', '.ext-pb-keyword', function ( e ) {
        if ( e.key === 'Enter' ) { e.preventDefault(); pbSearch( $( this ).val().trim() ); }
    });
    $( document ).on( 'change', '.ext-pb-check-all', function () {
        $( '#ext-prodbrowser .ext-pb-row' ).prop( 'checked', $( this ).is( ':checked' ) );
    });

    $( document ).on( 'click', '.ext-pb-choose', function () {
        var $checked = $( '#ext-prodbrowser .ext-pb-row:checked' );
        if ( pbTargetTable && $checked.length ) {
            pbTargetTable.find( '.ext-no-row' ).remove();
            $checked.each( function () {
                var idx = pbTargetTable.find( 'tr' ).length;
                pbTargetTable.append( rangeRowHtml( idx, $( this ).data( 'id' ), $( this ).data( 'name' ) ) );
            });
        }
        closeProductBrowser();
    });

    $( document ).on( 'click', '.ext-pb-close', closeProductBrowser );
    $( document ).on( 'click', '.ext-pb-overlay', function ( e ) {
        if ( e.target === this ) closeProductBrowser();
    });

    // ── Group-in-groups limit visibility ─────────────────────────────────────

    $( document ).on( 'change', '[name$="[group]"]', function () {
        updateGroupDep( $( this ).closest( '.ext-method-form, .ext-subtab-pane' ) );
    });

    // ── "Help" link: toggle the collapsible help panel below a field ──────────
    $( document ).on( 'click', '.ocm-more-toggle', function ( e ) {
        e.preventDefault();
        $( this ).closest( '.ocm-more' ).next( '.ocm-more-container' ).slideToggle( 120 );
    });

    function updateGroupDep( $ctx ) {
        var val     = $ctx.find( '[name$="[group]"]' ).val();
        var showLim = val === 'lowest' || val === 'highest';
        // The global group-limit lives in the group table footer cell, so toggle
        // the select itself (not its row, which also holds the label + type).
        $ctx.find( '.ext-dep-group' ).toggle( showLim );
    }

    function updateAllDepCheckboxes( $ctx ) {
        $ctx.find( 'input[name$="_all]"]' ).each( function () {
            var name    = $( this ).attr( 'name' ).replace( /^.*\[(\w+)\]$/, '$1' );
            var checked = $( this ).is( ':checked' );
            $ctx.find( 'tr[data-ocm="' + name + '"]' ).toggleClass( 'ext-dep-hidden', checked );
        });
    }

    $( document ).on( 'change', 'input[name$="_all]"]', function () {
        var name    = $( this ).attr( 'name' ).replace( /^.*\[(\w+)\]$/, '$1' );
        var checked = $( this ).is( ':checked' );
        $( this ).closest( '.ext-method-form' ).find( 'tr[data-ocm="' + name + '"]' ).toggleClass( 'ext-dep-hidden', checked );
    });

    // Product Rule selects: "For any" (empty value) hides the dependent field.
    var ruleSelects = [ 'category', 'product', 'attribute', 'manufacturer_rule' ];

    function updateProductRuleDeps( $ctx ) {
        ruleSelects.forEach( function ( name ) {
            var $sel = $ctx.find( 'select[name$="[' + name + ']"]' );
            if ( ! $sel.length ) return;
            $ctx.find( 'tr[data-ocm="' + name + '"]' ).toggleClass( 'ext-dep-hidden', $sel.val() === '' );
        });
    }

    $( document ).on( 'change', 'select[name$="[category]"], select[name$="[product]"], select[name$="[attribute]"], select[name$="[manufacturer_rule]"]', function () {
        var name = $( this ).attr( 'name' ).replace( /^.*\[(\w+)\]$/, '$1' );
        $( this ).closest( '.ext-method-form' ).find( 'tr[data-ocm="' + name + '"]' ).toggleClass( 'ext-dep-hidden', $( this ).val() === '' );
    });

    // ── Combobox multi-select (Product Rules): tags + dropdown checkbox list ───
    // Rebuild the selected-tags row from the checked boxes of one combo.
    function comboSyncTags( $cg ) {
        var $tags = $cg.children( '.ext-combo-tags' );
        if ( ! $tags.length ) { $tags = $( '<div class="ext-combo-tags"></div>' ).prependTo( $cg ); }
        $tags.empty();
        $cg.find( '.ocm-checkgroup-checkbox input[type="checkbox"]:checked' ).each( function () {
            var $cb = $( this );
            $tags.append(
                '<span class="ext-combo-tag" data-val="' + escAttr( $cb.val() ) + '">'
                + escHtml( $cb.closest( 'label' ).text().trim() )
                + '<button type="button" class="ext-combo-tag-x" tabindex="-1">&times;</button></span>'
            );
        });
    }

    function initCombos( $ctx ) {
        $ctx.find( '.ext-combo .ocm-checkgroup' ).each( function () {
            var $cg = $( this );
            comboSyncTags( $cg );
            // "Remove All" button just below the search box (clears every pick).
            if ( ! $cg.children( '.ext-combo-clear' ).length ) {
                $( '<button type="button" class="button ext-combo-clear">' + ( i18n.removeAll || 'Remove All' ) + '</button>' )
                    .insertAfter( $cg.children( '.ocm-checkgroup-search' ) );
            }
        } );
    }

    // "Remove All" — untick every box in this combo and clear its tags.
    $( document ).on( 'click', '.ext-combo-clear', function ( e ) {
        e.stopPropagation();
        var $cg = $( this ).closest( '.ocm-checkgroup' );
        $cg.find( '.ocm-checkgroup-checkbox input[type="checkbox"]:checked' ).prop( 'checked', false );
        comboSyncTags( $cg );
    });

    // Open the dropdown when the search gets focus (or is clicked).
    $( document ).on( 'focus click', '.ext-combo .ocm-search', function ( e ) {
        e.stopPropagation();
        $( this ).closest( '.ocm-checkgroup' ).addClass( 'ext-combo-open' );
    });
    // Ticking a box updates the tag row.
    $( document ).on( 'change', '.ext-combo .ocm-checkgroup-checkbox input[type="checkbox"]', function () {
        comboSyncTags( $( this ).closest( '.ocm-checkgroup' ) );
    });
    // Removing a tag unticks its box.
    $( document ).on( 'click', '.ext-combo-tag-x', function () {
        var $tag = $( this ).closest( '.ext-combo-tag' );
        var $cg  = $tag.closest( '.ocm-checkgroup' );
        $cg.find( '.ocm-checkgroup-checkbox input[value="' + $tag.data( 'val' ) + '"]' ).prop( 'checked', false );
        comboSyncTags( $cg );
    });
    // Close all combo dropdowns on outside click.
    $( document ).on( 'click', function ( e ) {
        if ( ! $( e.target ).closest( '.ext-combo .ocm-checkgroup' ).length ) {
            $( '.ext-combo .ocm-checkgroup' ).removeClass( 'ext-combo-open' );
        }
    });

    // ── Sub-group select → limit visibility (global settings) ────────────────

    $( document ).on( 'change', '.ext-sub-group-select', function () {
        var i      = $( this ).data( 'group' );
        var val    = $( this ).val();
        var $limit = $( '.ext-sub-group-limit[data-group="' + i + '"]' );
        if ( val === 'lowest' || val === 'highest' ) {
            $limit.show();
        } else {
            $limit.hide();
        }
    });

    // ── Country → Region/State filter (client-side, no AJAX) ─────────────────
    // Zone values are "CC:state_code" (e.g. "US:CA"), so we can filter
    // instantly by matching the country-code prefix — no network round-trip.

    function filterZonesByCountries( $form ) {
        var selected = [];
        $form.find( 'tr.ext-country-row .ocm-checkgroup-checkbox input[type="checkbox"]:checked' ).each( function () {
            selected.push( $( this ).val() );
        });

        var $zoneBox = $form.find( 'tr.ext-zone-row .ocm-checkgroup-checkbox' );

        if ( ! selected.length ) {
            $zoneBox.find( 'label' ).show();
            return;
        }

        $zoneBox.find( 'label' ).each( function () {
            var val     = $( this ).find( 'input[type="checkbox"]' ).val() || '';
            var country = val.split( ':' )[0];
            $( this ).toggle( selected.indexOf( country ) !== -1 );
        });
    }

    $( document ).on( 'change', 'tr.ext-country-row .ocm-checkgroup-checkbox input[type="checkbox"]', function () {
        filterZonesByCountries( $( this ).closest( '.ext-method-form' ) );
    });

    // When country "For Any" is toggled, reset zone to show all
    $( document ).on( 'change', 'tr.ext-country-row .checkbox-inline input[type="checkbox"]', function () {
        var $form = $( this ).closest( '.ext-method-form' );
        $form.find( 'tr.ext-zone-row .ocm-checkgroup-checkbox label' ).show();
    });

    // Show Add Region/State row only when zone "For Any" is NOT checked
    function updateCustomZoneRowVisibility( $form ) {
        var forAny = $form.find( 'tr.ext-zone-row .checkbox-inline input[type="checkbox"]' ).is( ':checked' );
        $form.find( 'tr.ext-custom-zone-row' ).toggle( ! forAny );
    }

    $( document ).on( 'change', 'tr.ext-zone-row .checkbox-inline input[type="checkbox"]', function () {
        updateCustomZoneRowVisibility( $( this ).closest( '.ext-method-form' ) );
    });

    // ── Custom Region tag input ───────────────────────────────────────────────

    function czRegionLabel( val ) {
        var idx = val.indexOf( ':' );
        return idx !== -1 ? val.slice( idx + 1 ) : val;
    }

    function czBuildSuggestions( $form ) {
        var cc    = $form.find( '.ext-cz-country' ).val();
        var term  = $form.find( '.ext-cz-name' ).val().toLowerCase().trim();
        var $sugg = $form.find( '.ext-cz-suggestions' );
        var added = [];
        $form.find( '.ext-cz-tags .ext-cz-tag' ).each( function () {
            added.push( $( this ).attr( 'data-cz-val' ) );
        });

        var items = [];
        $form.find( 'tr.ext-zone-row .ocm-checkgroup-checkbox label' ).each( function () {
            var val = $( this ).find( 'input[type="checkbox"]' ).val() || '';
            if ( val.indexOf( cc + ':' ) !== 0 ) return;
            if ( added.indexOf( val ) !== -1 ) return;
            var region = czRegionLabel( val );
            if ( term && region.toLowerCase().indexOf( term ) === -1 ) return;
            items.push( { val: val, label: region } );
        });

        $sugg.empty();
        if ( ! items.length ) { $sugg.hide(); return; }

        $.each( items.slice( 0, 20 ), function ( _, item ) {
            $sugg.append(
                '<div class="ext-cz-sugg-item" data-cz-val="' + escAttr( item.val ) + '">'
                + escHtml( item.label ) + '</div>'
            );
        });
        $sugg.show();
    }

    function czAddTag( $form, val, label ) {
        var $tags = $form.find( '.ext-cz-tags' );
        if ( $tags.find( '[data-cz-val="' + val + '"]' ).length ) return;

        $tags.append(
            '<span class="ext-tag ext-cz-tag" data-cz-val="' + escAttr( val ) + '">'
            + escHtml( label )
            + '<button type="button" class="ext-tag-remove" tabindex="-1" aria-label="Remove">&times;</button>'
            + '</span>'
        );

        var $cb = $form.find( 'tr.ext-zone-row .ocm-checkgroup-checkbox input[value="' + val + '"]' );
        if ( $cb.length ) {
            $cb.prop( 'checked', true );
        } else {
            var cc     = val.split( ':' )[0];
            var cLabel = $form.find( '.ext-cz-country option[value="' + cc + '"]' ).text().replace( /^\w+:\s*/, '' );
            $form.find( 'tr.ext-zone-row .ocm-checkgroup-checkbox' ).append(
                '<label class="ext-cz-label">'
                + '<input type="checkbox" name="extnify_fee[zone][]" value="' + escAttr( val ) + '" checked /> '
                + escHtml( cLabel + ' — ' + label )
                + '</label>'
            );
        }
    }

    function czRemoveTag( $form, val ) {
        $form.find( '.ext-cz-tags [data-cz-val="' + val + '"]' ).remove();
        var $cb = $form.find( 'tr.ext-zone-row .ocm-checkgroup-checkbox input[value="' + val + '"]' );
        if ( $cb.length ) {
            if ( $cb.closest( 'label' ).hasClass( 'ext-cz-label' ) ) {
                $cb.closest( 'label' ).remove();
            } else {
                $cb.prop( 'checked', false );
            }
        }
    }

    function czInitTags( $form ) {
        var cc    = $form.find( '.ext-cz-country' ).val();
        var $tags = $form.find( '.ext-cz-tags' );
        $tags.empty();
        $form.find( 'tr.ext-zone-row .ocm-checkgroup-checkbox input[type="checkbox"]:checked' ).each( function () {
            var val = $( this ).val();
            if ( val.indexOf( cc + ':' ) !== 0 ) return;
            var label = czRegionLabel( val );
            if ( ! $tags.find( '[data-cz-val="' + val + '"]' ).length ) {
                $tags.append(
                    '<span class="ext-tag ext-cz-tag" data-cz-val="' + escAttr( val ) + '">'
                    + escHtml( label )
                    + '<button type="button" class="ext-tag-remove" tabindex="-1" aria-label="Remove">&times;</button>'
                    + '</span>'
                );
            }
        });
    }

    // Country dropdown change → rebuild tags + clear input
    $( document ).on( 'change', '.ext-cz-country', function () {
        var $form = $( this ).closest( '.ext-method-form' );
        czInitTags( $form );
        $form.find( '.ext-cz-name' ).val( '' );
        $form.find( '.ext-cz-suggestions' ).hide();
    });

    // Auto-sync cz-country when a country is checked in the checkgroup above
    $( document ).on( 'change', 'tr.ext-country-row .ocm-checkgroup-checkbox input[type="checkbox"]', function () {
        if ( ! $( this ).is( ':checked' ) ) return;
        var cc    = $( this ).val();
        var $form = $( this ).closest( '.ext-method-form' );
        var $sel  = $form.find( '.ext-cz-country' );
        if ( $sel.find( 'option[value="' + cc + '"]' ).length ) {
            $sel.val( cc );
            czInitTags( $form );
            $form.find( '.ext-cz-name' ).val( '' );
            $form.find( '.ext-cz-suggestions' ).hide();
        }
    });

    // Typing in the field → show matching suggestions
    $( document ).on( 'input', '.ext-cz-name', function () {
        czBuildSuggestions( $( this ).closest( '.ext-method-form' ) );
    });

    // Focus → show full list for current country
    $( document ).on( 'focus', '.ext-cz-name', function () {
        czBuildSuggestions( $( this ).closest( '.ext-method-form' ) );
    });

    // Click a suggestion → add as tag
    $( document ).on( 'click', '.ext-cz-sugg-item', function () {
        var val   = $( this ).attr( 'data-cz-val' );
        var label = $( this ).text();
        var $form = $( this ).closest( '.ext-method-form' );
        czAddTag( $form, val, label );
        $form.find( '.ext-cz-name' ).val( '' ).focus();
        $form.find( '.ext-cz-suggestions' ).hide();
    });

    // Enter → pick exact suggestion match, or add as custom region
    $( document ).on( 'keydown', '.ext-cz-name', function ( e ) {
        if ( e.key !== 'Enter' ) return;
        e.preventDefault();
        var $form = $( this ).closest( '.ext-method-form' );
        var name  = $.trim( $( this ).val() );
        if ( ! name ) return;

        var $exact = $form.find( '.ext-cz-sugg-item' ).filter( function () {
            return $( this ).text().toLowerCase() === name.toLowerCase();
        });
        if ( $exact.length ) { $exact.first().trigger( 'click' ); return; }

        var cc = $form.find( '.ext-cz-country' ).val();
        czAddTag( $form, cc + ':' + name, name );
        $( this ).val( '' );
        $form.find( '.ext-cz-suggestions' ).hide();
    });

    // Tag × → remove tag and uncheck / remove zone entry
    $( document ).on( 'click', '.ext-cz-tag .ext-tag-remove', function () {
        var $tag  = $( this ).closest( '.ext-cz-tag' );
        var val   = $tag.attr( 'data-cz-val' );
        var $form = $tag.closest( '.ext-method-form' );
        czRemoveTag( $form, val );
        czBuildSuggestions( $form );
    });

    // Click outside tag input → close suggestions
    $( document ).on( 'click', function ( e ) {
        if ( ! $( e.target ).closest( '.ext-cz-tag-input' ).length ) {
            $( '.ext-cz-suggestions' ).hide();
        }
    });

    // ── Autofill search (product / category / customer / coupon) ─────────────

    var searchTimer = null;

    var autofillActions = {
        product:           actionPrefix + 'search_products',
        category:          actionPrefix + 'search_categories',
        customer:          actionPrefix + 'search_customers',
        coupon:            actionPrefix + 'search_coupons',
        attribute:         actionPrefix + 'search_attributes',
        manufacturer:      actionPrefix + 'search_manufacturer',
        method:            actionPrefix + 'search_methods'
    };

    function runAutofillSearch( $input, term ) {
        var action = autofillActions[ $input.data( 'browser' ) ];
        var $list  = $input.siblings( '.ext-autofill-list' );
        if ( ! action ) return;
        var $sel   = $input.closest( '.ext-autofill-wrap' ).find( '.ext-autofill-selected' );
        // Exclude the method currently being edited from its own method search.
        var exclude = $input.closest( '.ext-method-form' ).find( '[name="ext_method_id"]' ).val() || '';
        $.get( ajax, { action: action, term: term, nonce: nonce, exclude: exclude } )
            .done( function ( resp ) {
                if ( ! resp.success ) return;
                $list.empty();
                var shown = 0;
                $.each( resp.data, function ( _, item ) {
                    if ( $sel.find( '[value="' + item.value + '"]' ).length ) return; // already picked
                    $list.append(
                        '<div class="ext-autofill-result" data-val="' + escAttr( item.value ) + '">' + escHtml( item.name ) + '</div>'
                    );
                    shown++;
                });
                if ( shown ) { $list.show(); } else { $list.hide(); }
            });
    }

    // Show the list as a dropdown on focus (fetch top results, no typing needed).
    $( document ).on( 'focus', '.ext-autofill-search', function () {
        var $input = $( this );
        if ( ! autofillActions[ $input.data( 'browser' ) ] ) return;
        var $list = $input.siblings( '.ext-autofill-list' );
        $( '.ext-autofill-list' ).not( $list ).hide();   // only one dropdown open at a time
        if ( $list.children().length ) { $list.show(); return; }
        runAutofillSearch( $input, '' );
    });

    $( document ).on( 'input', '.ext-autofill-search', function () {
        var $input = $( this );
        var $list  = $input.siblings( '.ext-autofill-list' );

        clearTimeout( searchTimer );
        searchTimer = setTimeout( function () {
            runAutofillSearch( $input, $input.val() );
        }, 250 );
    });

    $( document ).on( 'click', '.ext-autofill-result', function () {
        var $res   = $( this );
        var val    = $res.data( 'val' );
        var label  = $res.text();
        var $wrap  = $res.closest( '.ext-autofill-wrap' );
        var $sel   = $wrap.find( '.ext-autofill-selected' );
        var name   = $wrap.data( 'name' );
        var $list  = $res.closest( '.ext-autofill-list' );

        if ( ! $sel.find( '[value="' + val + '"]' ).length ) {
            $sel.append(
                '<span class="ext-tag">' + escHtml( label )
                + '<input type="hidden" name="' + name + '" value="' + escAttr( val ) + '" />'
                + '<button type="button" class="ext-tag-remove" tabindex="-1">&times;</button>'
                + '</span>'
            );
        }
        // Multi-pick: keep the dropdown open, drop the chosen row, refocus the
        // search so several items can be selected in a row.
        $res.remove();
        if ( ! $list.children().length ) { $list.hide(); }
        $wrap.find( '.ext-autofill-search' ).trigger( 'focus' );
    });

    $( document ).on( 'click', '.ext-tag-remove', function () {
        $( this ).closest( '.ext-tag' ).remove();
    });

    $( document ).on( 'click', '.ext-autofill-remove-all', function () {
        $( this ).closest( '.ext-autofill-wrap' ).find( '.ext-autofill-selected' ).empty();
    });

    // ── Checkbox attr (show/hide dependent fields) ────────────────────────────

    $( document ).on( 'change', '.ext-attr-checkbox', function () {
        var $cb   = $( this );
        var attr  = $cb.data( 'attr' );
        var show  = ! $cb.is( ':checked' );
        $( '[data-dep-attr="' + attr + '"]' ).closest( 'tr' ).toggle( show );
    });

    // ── Range table ───────────────────────────────────────────────────────────

    // Build a cost-table row. In Per Product Cost mode the Name cell holds the
    // chosen product (hidden id + name); otherwise it stays empty.
    function rangeRowHtml( idx ) {
        var n = 'extnify_fee[ranges][' + idx + ']';
        // Free plugin: Start / End / Cost / Remove only (blocks, partial, per-product
        // are Pro). Keep this in sync with get_ranges_html() in the controller.
        return '<tr rel="' + idx + '">'
            + '<td><input type="text" class="small-text" name="' + n + '[start]" value="" /></td>'
            + '<td><input type="text" class="small-text" name="' + n + '[end]" value="" /></td>'
            + '<td><input type="text" class="small-text" name="' + n + '[cost]" value="" /></td>'
            + '<td><button type="button" class="button ext-range-remove">Remove</button></td>'
            + '</tr>';
    }

    $( document ).on( 'click', '.ext-range-add-row', function () {
        var $container = $( this ).closest( '.ext-range-container' );
        var $table     = $container.find( 'tbody' );
        // Per Product Cost → pick products via the browser modal.
        if ( $container.hasClass( 'ext-range-product' ) ) {
            openProductBrowser( $table );
            return;
        }
        $table.find( '.ext-no-row' ).remove();
        $table.append( rangeRowHtml( $table.find( 'tr' ).length ) );
    });

    $( document ).on( 'click', '.ext-range-remove', function () {
        $( this ).closest( 'tr' ).remove();
    });

    $( document ).on( 'click', '.ext-range-remove-all', function () {
        $( this ).closest( '.ext-range-container' ).find( 'tbody tr' ).remove();
    });

    // ── Sub-options ───────────────────────────────────────────────────────────

    var subOptIndex = 0;

    $( document ).on( 'click', '.ext-add-sub-opt', function () {
        var $list = $( this ).closest( 'div' ).siblings( '.ext-sub-options-list' );
        subOptIndex = $list.find( '.ext-sub-opt-row' ).length;
        var n   = 'extnify_fee[sub_options][' + subOptIndex + ']';
        $list.append(
            '<div class="ext-sub-opt-row" data-index="' + subOptIndex + '">'
            + '<input type="text" name="' + n + '[name]" placeholder="Option Name" class="regular-text" />'
            + '<input type="text" name="' + n + '[cost]" placeholder="e.g. +10" class="small-text" />'
            + '<button type="button" class="button ext-sub-opt-remove"><span class="dashicons dashicons-trash"></span></button>'
            + '<button type="button" class="button ext-sub-opt-drag"><span class="dashicons dashicons-move"></span></button>'
            + '</div>'
        );
    });

    $( document ).on( 'click', '.ext-sub-opt-remove', function () {
        $( this ).closest( '.ext-sub-opt-row' ).remove();
    });

    $( document ).on( 'click', '.ext-sub-opt-remove-all', function () {
        $( this ).closest( '.ext-mtab-pane' ).find( '.ext-sub-options-list' ).empty();
    });

    // Sortable sub-options
    $( document ).on( 'mouseenter', '.ext-sub-options-list', function () {
        if ( ! $( this ).hasClass( 'ui-sortable' ) ) {
            $( this ).sortable({ handle: '.ext-sub-opt-drag', axis: 'y' });
        }
    });

    // ── CSV Export ────────────────────────────────────────────────────────────
    // Downloads the current (live, including unsaved edits) cost-range rows as a
    // CSV that the importer above can read back.

    function csvCell( v ) {
        v = ( v == null ) ? '' : String( v );
        return /[",\n]/.test( v ) ? '"' + v.replace( /"/g, '""' ) + '"' : v;
    }

    $( document ).on( 'click', '.ext-range-export-btn', function () {
        var $container = $( this ).closest( '.ext-range-container' );
        var fields     = [ 'start', 'end', 'cost', 'block', 'partial' ];
        var lines      = [ fields.join( ',' ) ];

        $container.find( 'tbody tr' ).not( '.ext-no-row' ).each( function () {
            var $tr = $( this );
            lines.push( fields.map( function ( f ) {
                return csvCell( $tr.find( '[name$="[' + f + ']"]' ).val() );
            } ).join( ',' ) );
        });

        if ( lines.length < 2 ) {
            showToast( i18n.noRowsExport || 'No rows found — failed to export.', 'error', 'method' );
            return;
        }

        var blob = new Blob( [ lines.join( '\n' ) + '\n' ], { type: 'text/csv;charset=utf-8' } );
        var url  = URL.createObjectURL( blob );
        var a    = document.createElement( 'a' );
        a.href     = url;
        a.download = 'ext-cost-ranges.csv';
        document.body.appendChild( a );
        a.click();
        a.remove();
        URL.revokeObjectURL( url );
    });

    // ── CSV Import ────────────────────────────────────────────────────────────

    $( document ).on( 'click', '.ext-range-import-btn, .ext-sub-opt-import-btn', function () {
        var dest  = $( this ).hasClass( 'ext-sub-opt-import-btn' ) ? 'suboptions' : 'price';
        var $form = $( this ).closest( '.ext-method-form' );   // scope to THIS method's pane
        var $file = $( '<input type="file" accept=".csv,text/csv" style="display:none" />' );
        $( 'body' ).append( $file );
        $file.trigger( 'click' );
        $file.on( 'change', function () {
            var formData = new FormData();
            formData.append( 'action', actionPrefix + 'import_csv' );
            formData.append( 'nonce',  nonce );
            formData.append( 'dest',   dest );
            formData.append( 'file',   this.files[0] );
            $.ajax({ url: ajax, type: 'POST', data: formData, processData: false, contentType: false })
                .done( function ( resp ) {
                    if ( resp && resp.success ) {
                        var data = ( resp.data && resp.data.data ) || [];
                        if ( ! data.length ) {
                            showToast( i18n.csvEmpty || 'No rows found — check the CSV header row.', 'error', 'method' );
                            return;
                        }
                        applyCsvImport( data, resp.data.dest, $form );
                        showToast( ( i18n.csvImported || 'Imported %d row(s). Click Save to keep them.' ).replace( '%d', data.length ), 'success', 'method' );
                    } else {
                        showToast( ( resp && resp.data && resp.data.message ) || i18n.csvImportFail || 'CSV import failed.', 'error', 'method' );
                    }
                })
                .fail( function () {
                    showToast( i18n.csvImportFail || 'CSV import failed.', 'error', 'method' );
                });
            $file.remove();
        });
    });

    function applyCsvImport( rows, dest, $form ) {
        if ( dest === 'price' ) {
            var $container = $form.find( '.ext-range-container' );
            $container.find( 'tbody tr' ).remove();
            $.each( rows, function ( i, row ) {
                $container.find( '.ext-range-add-row' ).first().trigger( 'click' );
                var $tr = $container.find( 'tbody tr:last' );
                $.each( row, function ( k, v ) {
                    $tr.find( '[name$="[' + k + ']"]' ).val( v );
                });
            });
        } else if ( dest === 'suboptions' ) {
            var $list = $form.find( '.ext-sub-options-list' );
            $list.empty();
            $.each( rows, function ( i, row ) {
                var n = 'extnify_fee[sub_options][' + i + ']';
                $list.append(
                    '<div class="ext-sub-opt-row" data-index="' + i + '">'
                    + '<input type="text" name="' + n + '[name]" value="' + escAttr( row.name || '' ) + '" class="regular-text" />'
                    + '<input type="text" name="' + n + '[cost]" value="' + escAttr( row.cost || '' ) + '" class="small-text" />'
                    + '<button type="button" class="button ext-sub-opt-remove"><span class="dashicons dashicons-trash"></span></button>'
                    + '<button type="button" class="button ext-sub-opt-drag"><span class="dashicons dashicons-move"></span></button>'
                    + '</div>'
                );
            });
        }
    }

    // ── Import file name display ──────────────────────────────────────────────

    $( document ).on( 'change', '#ext-import-file', function () {
        var $label = $( '.ext-file-name' );
        if ( this.files && this.files[0] ) {
            $label.text( this.files[0].name ).addClass( 'ext-file-chosen' );
        }
        $( '.ext-file-required' ).remove();
    });

    // ── Import: require file before submit ────────────────────────────────────

    $( document ).on( 'click', '[name="ext_do_import"]', function ( e ) {
        var fileInput = $( '#ext-import-file' )[0];
        if ( fileInput && fileInput.files && fileInput.files.length ) {
            return; // file selected — allow normal submit
        }
        e.preventDefault();
        if ( $( '.ext-file-required' ).length ) return;
        var $msg = $( '<p class="ext-file-required">'
            + '<span class="dashicons dashicons-warning"></span>'
            + ' No file selected. Please choose a JSON file first.'
            + '</p>' );
        $( '.ext-io-file-row' ).after( $msg );
        setTimeout( function () {
            $msg.addClass( 'ext-file-required-hide' );
            setTimeout( function () { $msg.remove(); }, 350 );
        }, 3000 );
    });

    // ── Import result toast ───────────────────────────────────────────────────

    function dismissToast( $toast ) {
        $toast.addClass( 'ext-toast-hide' );
        setTimeout( function () { $toast.remove(); }, 400 );
    }

    // Floating toast, auto-dismiss. Always uses the fixed top-right stack (just
    // below the sticky topbar) so it stays visible no matter how far the form is
    // scrolled. The `scope` arg is kept for call-site compatibility but ignored.
    function showToast( msg, type, scope ) {
        type = type || 'success';
        var $stack = $( '#ext-toast-stack' );
        if ( ! $stack.length ) {
            $stack = $( '<div id="ext-toast-stack" class="ext-toast-stack"></div>' ).appendTo( 'body' );
        }

        var icon = type === 'error' ? 'dashicons-dismiss' : 'dashicons-yes-alt';
        var $t = $( '<div class="ext-toast ext-toast-' + type + '">'
            + '<span class="dashicons ' + icon + '"></span>'
            + '<span class="ext-toast-msg">' + escHtml( msg ) + '</span>'
            + '<button type="button" class="ext-toast-close"><span class="dashicons dashicons-no-alt"></span></button>'
            + '</div>' );
        $stack.append( $t );
        setTimeout( function () { dismissToast( $t ); }, 3000 );
    }

    var $importToast = $( '#ext-import-toast' );
    if ( $importToast.length ) {
        setTimeout( function () { dismissToast( $importToast ); }, 5000 );
    }

    // After a global save the page reloads with ?saved=1 (data-ext-saved on the
    // wrap); show it as a floating toast (no inline banner).
    if ( $( '.ext-wrap' ).attr( 'data-ext-saved' ) === '1' ) {
        showToast( i18n.settingsSaved || 'Settings saved.', 'success' );
    }

    $( document ).on( 'click', '.ext-toast-close', function () {
        dismissToast( $( this ).closest( '.ext-toast' ) );
    });

    // ── Checkgroup: "For Any" toggle ─────────────────────────────────────────

    $( document ).on( 'change', '.checkbox-inline input[type="checkbox"]', function () {
        var $group = $( this ).closest( 'td' ).find( '.ocm-checkgroup' );
        if ( $( this ).is( ':checked' ) ) {
            $group.removeClass( 'ocm-visible' );
        } else {
            $group.addClass( 'ocm-visible' );
        }
    });

    // ── Checkgroup: Check All / Uncheck All ───────────────────────────────────

    $( document ).on( 'click', '.ocm-check-uncheck', function ( e ) {
        e.preventDefault();
        var check  = $( this ).attr( 'rel' ) === 'checked';
        var $group = $( this ).closest( '.ocm-checkgroup' );
        $group.find( '.ocm-checkgroup-checkbox input[type="checkbox"]' ).prop( 'checked', check );
        $group.find( '.ocm-checkgroup-checkbox label' ).show();
        $group.find( '.ocm-check-selected' )
            .data( 'filtered', false )
            .removeClass( 'is-filtered' )
            .text( i18n.showSelected || 'Show Selected' );
    });

    // ── Checkgroup: Show Selected / Show All ──────────────────────────────────

    $( document ).on( 'click', '.ocm-check-selected', function ( e ) {
        e.preventDefault();
        var $link    = $( this );
        var $group   = $link.closest( '.ocm-checkgroup' );
        var filtered = $link.data( 'filtered' );
        if ( filtered ) {
            $group.find( '.ocm-checkgroup-checkbox label' ).show();
            $link.data( 'filtered', false ).removeClass( 'is-filtered' ).text( i18n.showSelected || 'Show Selected' );
        } else {
            $group.find( '.ocm-checkgroup-checkbox label' ).each( function () {
                $( this ).toggle( $( this ).find( 'input[type="checkbox"]' ).is( ':checked' ) );
            });
            $link.data( 'filtered', true ).addClass( 'is-filtered' ).text( i18n.showAll || 'Show All' );
        }
    });

    // ── Checkgroup: Live search filter ────────────────────────────────────────

    $( document ).on( 'input', '.ocm-search', function () {
        var term   = $( this ).val().toLowerCase().trim();
        $( this ).closest( '.ocm-checkgroup' )
            .find( '.ocm-checkgroup-checkbox label' )
            .each( function () {
                $( this ).toggle( ! term || $( this ).text().trim().toLowerCase().indexOf( term ) !== -1 );
            });
    });

    // ── Close autofill list on outside click ──────────────────────────────────

    $( document ).on( 'click', function ( e ) {
        if ( ! $( e.target ).closest( '.ext-autofill-wrap' ).length ) {
            $( '.ext-autofill-list' ).hide();
        }
    });

    // ── Help & Support: live debugging log ────────────────────────────────────

    var hsFilter = 'all';
    var hsTimer  = null;
    var hsLimit  = 60;

    function hsRender( entries ) {
        var $body = $( '.ext-hs-log-body' );
        if ( ! $body.length ) return;
        if ( ! entries || ! entries.length ) {
            $body.html( '<div class="ext-hs-log-empty">' + ( i18n.logEmpty || 'No log entries yet.' ) + '</div>' );
            $( '.ext-hs-count' ).text( 0 );
            return;
        }
        var html = '';
        entries.forEach( function ( e ) {
            var initial = ( e.level || '?' ).charAt( 0 ).toUpperCase();
            html += '<div class="ext-hs-entry ext-hs-lvl-' + escAttr( e.level ) + '" data-level="' + escAttr( e.level ) + '">'
                  + '<span class="ext-hs-avatar" aria-hidden="true">' + escHtml( initial ) + '</span>'
                  + '<div class="ext-hs-bubble">'
                  +   '<div class="ext-hs-meta"><span class="ext-hs-badge">' + escHtml( e.level ) + '</span>'
                  +     '<span class="ext-hs-time">' + escHtml( e.time || '' ) + '</span></div>'
                  +   '<div class="ext-hs-text">' + escHtml( e.message ) + '</div>'
                  + '</div></div>';
        } );
        $body.html( html );
        $( '.ext-hs-count' ).text( entries.length );
        hsApplyFilter();
        $body.scrollTop( $body[0].scrollHeight );
        // Do NOT size the panel here. hsRender runs on every auto-refresh; the panel
        // is in normal flow, so while the page is scrolled its measured top shrinks
        // and the height would balloon on each refresh. Size only on real layout
        // changes (open / resize / dismiss / tab).
    }

    function hsApplyFilter() {
        $( '.ext-hs-entry' ).each( function () {
            var lv = $( this ).data( 'level' );
            $( this ).toggle( hsFilter === 'all' || hsFilter === lv );
        } );
    }

    function hsFetch() {
        if ( ! $( '.ext-hs-log-body' ).length ) { hsStop(); return; }
        csrfPost( { action: actionPrefix + 'debug_log', limit: hsLimit } )
            .done( function ( resp ) { if ( resp && resp.success ) hsRender( resp.data.entries ); } );
    }

    function hsStop()  { if ( hsTimer ) { clearInterval( hsTimer ); hsTimer = null; } }
    function hsStart() { hsStop(); hsFetch(); hsTimer = setInterval( hsFetch, 4000 ); }

    // Size the log panel from its ACTUAL top offset, so it stays fully on-screen
    // no matter what sits above it (admin notices, other plugins' banners). The
    // body scrolls within; only the panel height adapts.
    function hsSizeLog() {
        var el = document.querySelector( '.ext-hs-log' );
        if ( ! el || ! el.offsetParent ) { return; } // not rendered / hidden
        var top = el.getBoundingClientRect().top;
        el.style.height = Math.max( 320, Math.min( window.innerHeight - 24, window.innerHeight - top - 24 ) ) + "px";
    }
    $( window ).on( 'resize', hsSizeLog );
    // Re-fit the log when a WP admin notice (e.g. an update banner) is dismissed —
    // it frees vertical space but fires no resize event.
    $( document ).on( 'click', '.notice-dismiss', function () { setTimeout( hsSizeLog, 250 ); } );

    // Kick off when the Help & Support subtab becomes visible.
    $( document ).on( 'click', '#ext-global-tabs .nav-tab[data-tab="help"]', function () {
        setTimeout( function () {
            hsSizeLog();
            if ( $( '.ext-hs-auto-cb' ).is( ':checked' ) ) { hsStart(); } else { hsFetch(); }
        }, 50 );
    } );

    // Filter tabs
    $( document ).on( 'click', '.ext-hs-filter', function () {
        $( '.ext-hs-filter' ).removeClass( 'active' );
        $( this ).addClass( 'active' );
        hsFilter = $( this ).data( 'level' );
        hsApplyFilter();
    } );

    // Auto toggle
    $( document ).on( 'change', '.ext-hs-auto-cb', function () {
        if ( $( this ).is( ':checked' ) ) { hsStart(); } else { hsStop(); }
    } );

    // Clear log
    $( document ).on( 'click', '.ext-hs-log-clear', function () {
        csrfPost( { action: actionPrefix + 'debug_clear' } ).done( function () { hsRender( [] ); } );
    } );

    // View history — toggle between the recent window and a larger one.
    $( document ).on( 'click', '.ext-hs-history', function () {
        hsLimit = ( hsLimit >= 500 ) ? 60 : 500;
        $( this ).find( '.ext-hs-history-label' )
            .text( hsLimit >= 500 ? ( i18n.showRecent || 'Recent' ) : ( i18n.viewHistory || 'View history' ) );
        hsFetch();
    } );

    // Open / close the log panel
    function hsSetToggleLabel() {
        var open = $( '.ext-hs' ).attr( 'data-log-open' ) === '1';
        $( '.ext-hs-toggle-label' ).text( open ? ( i18n.closeLog || 'Close log' ) : ( i18n.openLog || 'Open log' ) );
    }
    $( document ).on( 'click', '.ext-hs-log-close', function () {
        $( '.ext-hs' ).attr( 'data-log-open', '0' );
        hsSetToggleLabel();
        hsStop();
    } );
    $( document ).on( 'click', '.ext-hs-logtoggle', function () {
        var $hs  = $( '.ext-hs' );
        var open = $hs.attr( 'data-log-open' ) === '1';
        $hs.attr( 'data-log-open', open ? '0' : '1' );
        hsSetToggleLabel();
        if ( open ) { hsStop(); return; }
        // Panel is now visible — size it to the ACTUAL space left (banners/notices
        // above shift its top), so the bottom never falls off-screen.
        hsSizeLog();
        if ( $( '.ext-hs-auto-cb' ).is( ':checked' ) ) { hsStart(); } else { hsFetch(); }
    } );

    // Fit the layout shell to the viewport so it fills the window with no page
    // scroll — measures the real gap above it and the WP admin footer below.
    function extFitLayout() {
        var el = document.querySelector( '.ext-layout' );
        if ( ! el ) return;
        el.style.minHeight = '0px'; // reset so the measurement isn't inflated by a prior fit
        var top    = el.getBoundingClientRect().top;   // viewport-relative gap above
        var footer = document.getElementById( 'wpfooter' );
        var fh     = footer ? footer.offsetHeight : 0;
        var h      = window.innerHeight - top - fh - 16;
        el.style.minHeight = Math.max( 420, h ) + 'px';
    }
    extFitLayout();
    $( window ).on( 'resize', extFitLayout );

    // ── XSP initial load: show global sub-tabs ────────────────────────────────

    $( '.ext-subtab-pane' ).hide();
    $( '.ext-subtab-pane.active' ).show();

    // Mark Global Settings active on initial load
    $( '.ext-gs-trigger' ).addClass( 'ext-nav-active' );

    // ── Escape helpers ────────────────────────────────────────────────────────

    function escHtml( s ) {
        return String( s )
            .replace( /&/g, '&amp;' ).replace( /</g, '&lt;' )
            .replace( />/g, '&gt;' ).replace( /"/g, '&quot;' )
            .replace( /'/g, '&#039;' );
    }

    function escAttr( s ) {
        return String( s ).replace( /"/g, '&quot;' ).replace( /'/g, '&#039;' );
    }

});

/**
 * A post's first comment, read the way the server publishes it.
 * Copy of the website's webapp/src/lib/posts/first-comment-text.ts
 * (firstCommentFor + splitComposerFirstComment); tests/first-comment.test.js
 * pins the same cases.
 *
 * `platformSpecific._firstComment` (top level) is the post's first comment on
 * every network. `platformSpecific.<platform>._firstComment` overrides it for
 * that network: a non-blank string replaces it, a blank one means none there,
 * and anything else falls back to the top-level text.
 */
export function firstCommentFor( platformSpecific, platform ) {
	if ( ! platformSpecific || typeof platformSpecific !== 'object' || Array.isArray( platformSpecific ) ) return undefined;
	const perNetwork = platformSpecific[ platform ];
	if ( perNetwork && typeof perNetwork === 'object' && ! Array.isArray( perNetwork ) ) {
		const own = perNetwork._firstComment;
		if ( typeof own === 'string' ) return own.trim() ? own : undefined;
	}
	const shared = platformSpecific._firstComment;
	return typeof shared === 'string' && shared.trim() ? shared : undefined;
}

const isOptions = ( key, value ) =>
	! key.startsWith( '_' ) && !! value && typeof value === 'object' && ! Array.isArray( value );

/**
 * Splits saved options into the composer's single First comment field and the
 * rest. When every destination (`platforms`) would publish the same first
 * comment, or none would, network-level texts are folded into the field and
 * removed, which changes nothing that publishes. When destinations would get
 * different comments, everything stays where it is, so one network's comment
 * is never handed to the others.
 */
export function splitComposerFirstComment( platformSpecific, platforms ) {
	const { _firstComment: shared, ...rest } = platformSpecific || {};
	const top = typeof shared === 'string' ? shared : '';
	const hasNested = Object.entries( rest ).some( ( [ key, value ] ) => isOptions( key, value ) && '_firstComment' in value );
	if ( ! hasNested || platforms.length === 0 ) return { firstComment: top, rest };

	const effective = new Set( platforms.map( ( p ) => firstCommentFor( platformSpecific, p ) ?? '' ) );
	if ( effective.size !== 1 ) return { firstComment: top, rest };

	const folded = {};
	for ( const [ key, value ] of Object.entries( rest ) ) {
		if ( isOptions( key, value ) && '_firstComment' in value ) {
			const { _firstComment: _drop, ...others } = value;
			folded[ key ] = others;
		} else {
			folded[ key ] = value;
		}
	}
	return { firstComment: [ ...effective ][ 0 ], rest: folded };
}

/** Selected networks that carry their own first comment, for the composer to list. */
export function ownFirstComments( platformSpecific, platforms ) {
	return platforms.flatMap( ( platform ) => {
		const opts = platformSpecific?.[ platform ];
		if ( ! opts || typeof opts !== 'object' || Array.isArray( opts ) ) return [];
		return typeof opts._firstComment === 'string' ? [ { platform, text: opts._firstComment } ] : [];
	} );
}

/** The options without one network's own first comment. */
export function withoutOwnFirstComment( platformSpecific, platform ) {
	const opts = platformSpecific?.[ platform ];
	if ( ! opts || typeof opts !== 'object' || Array.isArray( opts ) ) return platformSpecific;
	const { _firstComment: _drop, ...others } = opts;
	return { ...platformSpecific, [ platform ]: others };
}

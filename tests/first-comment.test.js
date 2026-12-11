import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { firstCommentFor, splitComposerFirstComment, ownFirstComments, withoutOwnFirstComment } from '../lib/first-comment.js';
import { composerStateFromPost } from '../lib/post-state.js';

test( 'a network\'s own first comment wins; blank means none there; null falls back', () => {
	assert.equal( firstCommentFor( { _firstComment: 'Shared' }, 'x' ), 'Shared' );
	assert.equal( firstCommentFor( { linkedin: { _firstComment: 'Own' } }, 'linkedin' ), 'Own' );
	assert.equal( firstCommentFor( { linkedin: { _firstComment: 'Own' } }, 'x' ), undefined );
	assert.equal( firstCommentFor( { _firstComment: 'Shared', x: { _firstComment: '  ' } }, 'x' ), undefined );
	assert.equal( firstCommentFor( { _firstComment: 'Shared', x: { _firstComment: null } }, 'x' ), 'Shared' );
} );

test( 'folds into the field only when every destination gets the same text', () => {
	assert.deepEqual( splitComposerFirstComment( { linkedin: { _firstComment: 'Read', a: 1 } }, [ 'linkedin' ] ), { firstComment: 'Read', rest: { linkedin: { a: 1 } } } );
	const linkedinOnly = { linkedin: { _firstComment: 'Read' } };
	assert.deepEqual( splitComposerFirstComment( linkedinOnly, [ 'linkedin', 'x' ] ), { firstComment: '', rest: linkedinOnly } );
} );

test( 'opening a post keeps a LinkedIn-only comment and lists it; dropping it removes it', () => {
	const state = composerStateFromPost( {
		id: 5, content: 'Hi', status: 'draft', postFormat: 'post',
		postPlatforms: [ { channelId: 1, platform: 'linkedin' }, { channelId: 2, platform: 'x' } ],
		platformSpecific: { linkedin: { _firstComment: 'Read the article' } },
	} );
	assert.equal( state.firstComment, '' );
	assert.deepEqual( ownFirstComments( state.platformSpecific, [ 'linkedin', 'x' ] ), [ { platform: 'linkedin', text: 'Read the article' } ] );
	assert.deepEqual( withoutOwnFirstComment( state.platformSpecific, 'linkedin' ), { linkedin: {} } );
} );

test( 'opening a post whose only destination has its own comment puts it in the field', () => {
	const state = composerStateFromPost( {
		id: 6, content: 'Hi', status: 'draft', postFormat: 'post',
		postPlatforms: [ { channelId: 1, platform: 'linkedin' } ],
		platformSpecific: { linkedin: { _firstComment: 'Read the article' } },
	} );
	assert.equal( state.firstComment, 'Read the article' );
	assert.deepEqual( state.platformSpecific, { linkedin: {} } );
} );

// Same answers as the website's copy when it sits beside this repo.
const site = new URL( '../../bulk-publish/webapp/src/lib/posts/first-comment-text.ts', import.meta.url );
test( 'same rules as the website', { skip: ! existsSync( site ) }, () => {
	const src = readFileSync( site, 'utf8' );
	assert.match( src, /if \(typeof own === 'string'\) return own\.trim\(\) \? own : undefined;/ );
	assert.match( src, /if \(effective\.size !== 1\) return \{ firstComment: top, rest \};/ );
} );

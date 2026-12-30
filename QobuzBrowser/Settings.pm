package Plugins::QobuzBrowser::Settings;

# The plugin's page in LMS's settings: what the page (page.js) shows on an artist's page and under an album, the Hi-Res
# label on covers and the blurred sides of a picture. One choice for the whole server; the page reads it as it opens (Plugin.pm: settings).

use strict;
use base qw(Slim::Web::Settings);

use Slim::Utils::Prefs;

my $prefs = preferences('plugin.qobuzbrowser');

# An artist's sections, in the page's order: what the page calls each, its pref, its name (LMS's and the Qobuz plugin's own
# words, as on the page itself).
use constant ARTIST_SECTIONS => (
	{ key => 'latest',  pref => 'artistLatest',  name => 'PLUGIN_QOBUZBROWSER_LATEST_RELEASE' },
	{ key => 'songs',   pref => 'artistSongs',   name => 'SONGS' },
	{ key => 'albums',  pref => 'artistAlbums',  name => 'ALBUMS' },
	{ key => 'eps',     pref => 'artistEps',     name => 'RELEASE_TYPE_EPS' },
	{ key => 'singles', pref => 'artistSingles', name => 'RELEASE_TYPE_SINGLES' },
	{ key => 'sim',     pref => 'artistSimilar', name => 'PLUGIN_QOBUZ_SIMILAR_ARTISTS' },
);

# The buttons under an album's artists, the same way (on: as they start)
use constant ALBUM_LINKS => (
	{ key => 'composers', pref => 'albumComposers', name => 'PLUGIN_QOBUZBROWSER_COMPOSERS', on => 1 },
	{ key => 'label',   pref => 'albumLabel',   name => 'PLUGIN_QOBUZ_LABEL',             on => 1 },
	{ key => 'credits', pref => 'albumCredits', name => 'PLUGIN_QOBUZ_PERFORMERS',        on => 0 },
	{ key => 'booklet', pref => 'albumBooklet', name => 'PLUGIN_QOBUZ_BOOKLET',           on => 1 },
	{ key => 'qobuz',   pref => 'albumQobuz',   name => 'PLUGIN_QOBUZBROWSER_OPEN_QOBUZ', on => 0 },
);

# all sections shown, no label on covers, no blurred sides, until chosen otherwise
$prefs->init({
	hiresOnCovers => 0,
	blurredSides  => 0,
	(map { $_->{pref} => 1 } ARTIST_SECTIONS),
	(map { $_->{pref} => $_->{on} } ALBUM_LINKS),
});

# every setting is a box to tick
my @boxes = ('hiresOnCovers', 'blurredSides', map { $_->{pref} } ARTIST_SECTIONS, ALBUM_LINKS);

sub name { Slim::Web::HTTP::CSRF->protectName('PLUGIN_QOBUZBROWSER') }

sub page { Slim::Web::HTTP::CSRF->protectURI('plugins/QobuzBrowser/settings/basic.html') }

sub prefs { return ($prefs, @boxes) }

sub handler {
	my ($class, $client, $params, @args) = @_;

	if ($params->{saveSettings}) {
		# a box not ticked is not sent
		$params->{"pref_$_"} = $params->{"pref_$_"} ? 1 : 0 foreach @boxes;
	}

	return $class->SUPER::handler($client, $params, @args);
}

sub beforeRender {
	my ($class, $params) = @_;
	$params->{artistSections} = [ ARTIST_SECTIONS ];
	$params->{albumLinks} = [ ALBUM_LINKS ];
}

sub hiresOnCovers { return $prefs->get('hiresOnCovers') ? 1 : 0 }

sub blurredSides { return $prefs->get('blurredSides') ? 1 : 0 }

# the sections, and an album's buttons, not shown, as the page calls them
sub artistHidden { return map { $_->{key} } grep { !$prefs->get($_->{pref}) } ARTIST_SECTIONS }

sub albumHidden { return map { $_->{key} } grep { !$prefs->get($_->{pref}) } ALBUM_LINKS }

1;

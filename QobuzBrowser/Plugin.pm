package Plugins::QobuzBrowser::Plugin;

# Qobuz Browser: the Qobuz plugin's catalogue as a page inside Material Skin (6.5.1+). Every Qobuz read is the Qobuz
# plugin's own (its `qobuz items` menus, its login, its cache), but for lists in chosen genres (HomeExtras.pm). This plugin
# gives Material the page (page.js), its own app entry that opens it, Home shelves whose taps open it, and Qobuz's favourites
# with addresses that don't move (favourites). Tapping Qobuz itself still gives the Qobuz menu.

use strict;
use base qw(Slim::Plugin::OPMLBased);

use File::Path qw(make_path);
use JSON::XS::VersionOneAndTwo;
use Unicode::Normalize qw(NFD);
use URI::Escape qw(uri_escape uri_unescape);

use Slim::Control::Request;
use Slim::Utils::Log;
use Slim::Utils::PluginManager;
use Slim::Utils::Prefs;
use Slim::Utils::Strings qw(cstring);

use Plugins::QobuzBrowser::Settings;

# The last Qobuz plugin release the page was checked against (its menus are read by row text and order).
use constant QOBUZ_TESTED => '3.7.6';

my $log = Slim::Utils::Log->addLogCategory({
	category     => 'plugin.qobuzbrowser',
	defaultLevel => 'WARN',
	description  => 'PLUGIN_QOBUZBROWSER',
});

my $prefs = preferences('plugin.qobuzbrowser');
$prefs->init({ homeGenres => '' });

sub initPlugin {
	my $class = shift;

	# [needsClient, isQuery, hasTags, function]
	Slim::Control::Request::addDispatch(['qobuzbrowser', 'homegenres'], [0, 0, 1, \&homeGenres]);
	Slim::Control::Request::addDispatch(['qobuzbrowser', 'settings'], [0, 1, 1, \&settings]);
	Slim::Control::Request::addDispatch(['qobuzbrowser', 'labeltotal'], [1, 1, 1, \&labelTotal]);
	Slim::Control::Request::addDispatch(['qobuzbrowser', 'labelinfo'], [0, 1, 1, \&labelInfo]);
	Slim::Control::Request::addDispatch(['qobuzbrowser', 'composertotal'], [1, 1, 1, \&composerTotal]);
	Slim::Control::Request::addDispatch(['qobuzbrowser', 'composers'], [1, 1, 1, \&composers]);


	if (main::WEBUI) {
		Plugins::QobuzBrowser::Settings->new();
		require Slim::Web::HTTP;
		require Slim::Web::Pages;
		Slim::Web::Pages->addRawFunction(qr{plugins/QobuzBrowser/labels/}, \&labelImage);
	}
	eval { make_path(labelDir()) };
	$log->warn("Could not make the folder for label images: $@") if $@;

	$class->SUPER::initPlugin(
		feed   => \&handleFeed,
		tag    => 'qobuzbrowser',
		menu   => 'radios',
		is_app => 1,
	);
}

sub postinitPlugin {
	my $class = shift;

	my $qobuz = Slim::Utils::PluginManager->isEnabled('Plugins::Qobuz::Plugin');
	my $version = $qobuz && (Slim::Utils::PluginManager->dataForPlugin('Plugins::Qobuz::Plugin') || {})->{version} || '';
	if (!$qobuz) {
		$log->warn('The Qobuz plugin is not enabled: Qobuz Browser has nothing to show');
	} elsif ($version ne QOBUZ_TESTED) {
		$log->warn("Qobuz plugin $version; Qobuz Browser was last checked against " . QOBUZ_TESTED);
	}

	return unless Slim::Utils::PluginManager->isEnabled('Plugins::MaterialSkin::Plugin');

	# The page and its look: loaded into Material's own page (plain subs: called as functions). It opens when Material opens this
	# plugin's menu or one of its Home shelves' items.
	# Material before 6.5.1 can't load the page: no shelves either (they would be Qobuz's own again).
	return unless Plugins::MaterialSkin::Plugin->can('registerPluginJS');
	Plugins::MaterialSkin::Plugin::registerPluginJS('plugins/QobuzBrowser/html/page/page.js?r=' . $class->_pluginDataFor('version'));
	Plugins::MaterialSkin::Plugin::registerPluginCSS('plugins/QobuzBrowser/html/page/page.css?r=' . $class->_pluginDataFor('version'));

	if ($qobuz && Plugins::MaterialSkin::Plugin->can('registerHomeExtra')) {
		eval {
			require Plugins::QobuzBrowser::HomeExtras;
			Plugins::QobuzBrowser::HomeExtras->initPlugin();
		};
		$log->error("Could not load Qobuz Browser's Home shelves: $@") if $@;
	}
}

# The genres picked on the page (their names, "Jazz|Electronic"; '' for all), kept for the Home shelves (HomeExtras.pm): one
# choice for the whole server. Every Material on its Home page then reads its shelves again.
sub homeGenres {
	my $request = shift;

	my $genres = $request->getParam('genres');
	$genres = '' unless defined $genres;

	if ($genres ne ($prefs->get('homeGenres') || '')) {
		$prefs->set('homeGenres', $genres);
		Plugins::MaterialSkin::Plugin::signalHomeExtraUpdate() if Plugins::MaterialSkin::Plugin->can('signalHomeExtraUpdate');
	}

	$request->setStatusDone();
}

# The plugin's settings (Settings.pm), for the page: the sections of an artist's page not to show ("latest|songs"),
# the buttons under an album not to show ("credits|qobuz"), whether covers have the Hi-Res label, and whether a picture narrower than its place has blurred sides.
sub settings {
	my $request = shift;
	$request->addResult('artistHidden', join('|', Plugins::QobuzBrowser::Settings::artistHidden()));
	$request->addResult('albumHidden', join('|', Plugins::QobuzBrowser::Settings::albumHidden()));
	$request->addResult('hiresOnCovers', Plugins::QobuzBrowser::Settings::hiresOnCovers());
	$request->addResult('blurredSides', Plugins::QobuzBrowser::Settings::blurredSides());
	$request->setStatusDone();
}

# A classical album's composers (album: its id), for the page: each once, as they come in its tracks. (Any other album's are
# its songs' writers, often a dozen.)
sub composers {
	my $request = shift;

	$request->setStatusProcessing();
	Plugins::Qobuz::Plugin::getAPIHandler($request->client)->getAlbum(sub {
		my $album = shift;
		my (@found, %seen);

		if (ref $album && ref $album->{tracks} && Plugins::Qobuz::API::Common::isClassique($album)) {
			foreach my $composer (map { $_->{composer} } @{$album->{tracks}->{items} || []}) {
				next unless ref $composer && $composer->{id} && $composer->{name};
				next if $seen{$composer->{id}}++ || $seen{lc $composer->{name}}++;
				push @found, { id => $composer->{id}, name => $composer->{name} };
			}
		}

		$request->addResult('composers', \@found);
		$request->setStatusDone();
	}, $request->getParam('album'));
}

# A composer's page: the Qobuz plugin's own for an artist, whose releases are only those they play on themselves; here all
# that Qobuz has under their name, by type as there. Its address (favourite, below) holds their id.
sub composer {
	my ($client, $cb, $args, $id) = @_;

	Plugins::Qobuz::Plugin::getAPIHandler($client)->getArtist(sub {
		my $artist = shift;
		my @albums = grep { wanted($_) } @{ref $artist && ref $artist->{albums} && $artist->{albums}->{items} || []};

		my @releases = byType($client, @albums);

		Plugins::Qobuz::Plugin::QobuzArtist($client, sub {
			my $feed = shift;
			my ($row) = grep { ($_->{name} || '') eq cstring($client, 'PLUGIN_QOBUZ_RELEASES') } @{ref $feed && $feed->{items} || []};

			if ($row && @releases) {
				$row->{items} = \@releases;
				delete $row->{url};
			}
			$cb->($feed);
		}, $args, { artistId => $id });
	}, $id);
}

# Releases as the Qobuz plugin lists an artist's: by type, each under its heading where the plugin is set to group them
sub byType {
	my ($client, @albums) = @_;

	my %of;
	push @{$of{releaseType($_) || 'albums'}}, Plugins::Qobuz::Plugin::_albumItem($client, $_) foreach @albums;

	my @releases;
	foreach ([ albums => 'ALBUMS' ], [ eps => 'RELEASE_TYPE_EPS' ], [ singles => 'RELEASE_TYPE_SINGLES' ]) {
		my $items = $of{$_->[0]} || next;
		push @releases, { name => cstring($client, $_->[1]) . ' (' . scalar(@$items) . ')', type => 'header', playall => 1, items => $items } if preferences('plugin.qobuz')->get('groupReleases');
		push @releases, @$items;
	}
	return @releases;
}

# Not one the Qobuz plugin is set to hide on an artist's page (its hideAI)
sub wanted { return !($_[0]->{ai_generated} && preferences('plugin.qobuz')->get('hideAI')) }

# 200 of a composer's releases from a place ($offset) in Qobuz's list of them, without those of the types not wanted: as
# labelReleases, with an address of its own too.
sub composerReleases {
	my ($client, $cb, $args, $id, $types, $offset) = @_;

	my %hidden = map { $_ => 1 } split(/-/, $types);

	composerRead($client, $id, $offset, sub {
		my $albums = Plugins::Qobuz::API::Common::_precacheAlbum([ grep { wanted($_) && !$hidden{releaseType($_) || 'albums'} } @{shift->{items} || []} ]) || [];
		$cb->({ items => [ map { Plugins::Qobuz::Plugin::_albumItem($client, $_) } @$albums ] });
	});
}

# How many releases a composer has (id), for the page: of all types.
sub composerTotal {
	my $request = shift;

	$request->setStatusProcessing();
	composerRead($request->client, $request->getParam('id'), 0, sub {
		$request->addResult('total', shift->{total} || 0);
		$request->setStatusDone();
	});
}

# Qobuz's answer (its albums) for a composer; {} for none, or for other albums than asked for. (The first 200 are the Qobuz
# plugin's own read, its getArtist's, and share its cache.)
sub composerRead {
	my ($client, $id, $offset, $cb) = @_;

	Plugins::Qobuz::Plugin::getAPIHandler($client)->_get('artist/get', sub {
		my $result = shift;
		my $albums = ref $result && ref $result->{albums} ? $result->{albums} : {};
		$cb->(defined $albums->{offset} && $albums->{offset} != $offset ? {} : $albums);
	}, {
		artist_id => $id,
		extra     => 'albums',
		limit     => Plugins::Qobuz::API::Common::QOBUZ_DEFAULT_LIMIT(),
		($offset ? (offset => $offset) : ()),
	});
}

# The page of an album's label, laid out as an artist's: its first 200 releases, by type. Its address (favourite, below) holds
# the album's id.
sub label {
	my ($client, $cb, $args, $albumId) = @_;

	labelRead($client, $albumId, 0, sub {
		my $albums = Plugins::Qobuz::API::Common::_precacheAlbum(shift->{items} || []) || [];
		$cb->({ items => [{ name => cstring($client, 'PLUGIN_QOBUZ_RELEASES'), items => [ byType($client, @$albums) ] }] });
	});
}

# The images and texts of labels people make themselves, in a folder beside LMS's settings, which an update of the plugin leaves
# alone: "<label>.png" (or jpg, jpeg, webp), "<label>.nl.md" for a text in one language, "<label>.md" for one in any other.
sub labelDir { Slim::Utils::Prefs::dir() . '/qobuzbrowser/labels' }

use constant IMAGE_TYPES => { png => 'image/png', jpg => 'image/jpeg', jpeg => 'image/jpeg', webp => 'image/webp' };

sub labelFiles {
	opendir(my $dir, labelDir()) or return ();
	return sort grep { !/^\./ && -f labelDir() . "/$_" } readdir $dir;
}

# A name by its letters and digits alone: a file's can't have every character, and need not have the capitals or the accents
sub labelKey {
	my $name = shift;
	utf8::decode($name) if !utf8::is_utf8($name);
	$name = lc NFD($name);
	$name =~ s/\p{Mn}+//g;
	$name =~ s/[^\p{L}\p{N}]+/ /g;
	$name =~ s/^ | $//g;
	return $name;
}

# What the folder has on a label (name: Qobuz's; lang: the page's language), for the page: its image's address, its text. A
# file may leave out what Qobuz has in brackets at the end: "Deutsche Grammophon" for "Deutsche Grammophon (DG)".
sub labelInfo {
	my $request = shift;
	my $name = $request->getParam('name');
	my $lang = lc substr($request->getParam('lang') || '', 0, 2);
	$name = '' unless defined $name;
	(my $short = $name) =~ s/\s*\([^()]*\)\s*$//;

	my (%image, %text);
	foreach my $file (labelFiles()) {
		if ($file =~ /^(.+)\.(\w+)$/ && IMAGE_TYPES->{lc $2}) { $image{labelKey($1)} ||= $file }
		elsif ($file =~ /^(.+)\.([a-z]{2})\.md$/i) { $text{labelKey($1)}{lc $2} ||= $file }
		elsif ($file =~ /^(.+)\.md$/i) { $text{labelKey($1)}{any} ||= $file }
	}

	my @keys = grep { length } map { labelKey($_) } $name, $short;
	my ($image) = grep { $_ } map { $image{$_} } @keys;
	# its own language, the one for any, English, or what there is
	my ($text) = grep { $_ } map { my $of = $text{$_} || {}; (@$of{$lang, 'any', 'en'}, map { $of->{$_} } sort keys %$of) } @keys;

	# (with its time: a new image under the same name is shown at once)
	$request->addResult('image', '/plugins/QobuzBrowser/labels/' . uri_escape($image) . '?t=' . (stat(labelDir() . "/$image"))[9]) if $image;

	if ($text && open(my $fh, '<', labelDir() . "/$text")) {
		read($fh, my $md, 100_000);
		$md = '' unless defined $md;
		utf8::decode($md);
		$md =~ s/^\x{FEFF}//;
		$request->addResult('text', $md) if $md =~ /\S/;
	}
	$request->setStatusDone();
}

# An image of that folder, to the browser: only a file that is in it
sub labelImage {
	my ($httpClient, $response) = @_;
	return unless $httpClient->connected;

	my ($name) = $response->request->uri->path =~ m{([^/]+)$};
	$name = uri_unescape(defined $name ? $name : '');
	my ($type) = map { IMAGE_TYPES->{lc $_} } $name =~ /\.(\w+)$/;

	if ($type && grep { $_ eq $name } labelFiles()) {
		$response->code(200);
		$response->header('Cache-Control' => 'max-age=86400');
		return Slim::Web::HTTP::sendStreamingFile($httpClient, $response, $type, labelDir() . "/$name", '', 'noAttachment');
	}

	$response->code(404);
	$response->content_type('text/plain');
	$response->header('Connection' => 'close');
	$response->content('');
	$httpClient->send_response($response);
	Slim::Web::HTTP::closeHTTPSocket($httpClient);
}

# 200 of the releases of an album's label from a place ($offset) in Qobuz's list of them, without those of the types not wanted
# ("singles-eps"; "none"). Each such batch has an address of its own (favourite, below), which holds the album's id, the types
# and the place: a row's place in it stays right when the settings change or more batches are read.
sub labelReleases {
	my ($client, $cb, $args, $albumId, $types, $offset) = @_;

	my %hidden = map { $_ => 1 } split(/-/, $types);

	labelRead($client, $albumId, $offset, sub {
		my $albums = Plugins::Qobuz::API::Common::_precacheAlbum([ grep { !$hidden{releaseType($_) || 'albums'} } @{shift->{items} || []} ]) || [];
		$cb->({ items => [ map { Plugins::Qobuz::Plugin::_albumItem($client, $_) } @$albums ] });
	});
}

# How many releases the label of an album has (album: its id), for the page: of all types.
sub labelTotal {
	my $request = shift;

	$request->setStatusProcessing();
	labelRead($request->client, $request->getParam('album'), 0, sub {
		$request->addResult('total', shift->{total} || 0);
		$request->setStatusDone();
	});
}

# Qobuz's answer (its albums) for the label of an album; {} for none. (The first 200 are the Qobuz plugin's own read, its
# QobuzLabel's, and share its cache.)
sub labelRead {
	my ($client, $albumId, $offset, $cb) = @_;

	my $api = Plugins::Qobuz::Plugin::getAPIHandler($client);

	$api->getAlbum(sub {
		my $album = shift;
		my $label = ref $album && ref $album->{label} && $album->{label}->{id};
		return $cb->({}) if !$label;

		$api->_get('label/get', sub {
			my $result = shift;
			$cb->(ref $result && ref $result->{albums} ? $result->{albums} : {});
		}, {
			label_id => $label,
			extra    => 'albums',
			limit    => Plugins::Qobuz::API::Common::QOBUZ_DEFAULT_LIMIT(),
			($offset ? (offset => $offset) : ()),
		});
	}, $albumId);
}

# An album's type, as the Qobuz plugin tells them apart on an artist's page (its QobuzArtist); '' where Qobuz doesn't say
# how long it is.
sub releaseType {
	my $album = shift;
	my ($tracks, $secs) = ($album->{tracks_count} || 0, $album->{duration} || 0);

	return $secs >= 1800 || $tracks > 6 ? 'albums' : !$tracks ? '' : $tracks < 4 ? 'singles' : 'eps';
}

# What Material shows under the page, and every other skin or app shows instead of it: why there is no page. Asked for
# genres (by the page only): Qobuz's playlists in them; for a favourite's address (item_id 0-...): that.
sub handleFeed {
	my ($client, $cb, $args) = @_;

	return Plugins::QobuzBrowser::HomeBase::genrePlaylists($client, $cb, $args) if $args->{params}->{genres};
	return favourite($client, $cb, $args, $1, $2) if ($args->{params}->{item_id} || '') =~ /^0-([^.]+)(?:\.(\d+))?/;

	my $why = Slim::Utils::PluginManager->isEnabled('Plugins::Qobuz::Plugin') ? 'PLUGIN_QOBUZBROWSER_NEEDS_MATERIAL' : 'PLUGIN_QOBUZBROWSER_NEEDS_QOBUZ';

	$cb->({ items => [{ name => cstring($client, $why), type => 'text' }] });
}

# The page's address for a favourite holds its ids, never its place in the list, which moves when another is removed. LMS reads
# the 0 (the one item given here) and what follows the dot; $what: all favourites, or the ids as favourites() wrote them. A
# label has such an address too ("labelpage-<an album's id>"), its releases ("label-<an album's id>-<types not wanted>-<from>"), a composer ("composer-<id>")
# and a composer's releases ("releases-<id>-<types not wanted>-<from>").
sub favourite {
	my ($client, $cb, $args, $what, $n) = @_;

	if ($what =~ /^label-(\w+)-([a-z-]+)-(\d+)$/) {
		return $cb->({ items => [{ name => cstring($client, 'PLUGIN_QOBUZ_LABEL'), url => \&labelReleases, passthrough => [$1, $2, $3] }] });
	}

	if ($what =~ /^labelpage-(\w+)$/) {
		return $cb->({ items => [{ name => cstring($client, 'PLUGIN_QOBUZ_LABEL'), url => \&label, passthrough => [$1] }] });
	}

	if ($what =~ /^releases-(\d+)-([a-z-]+)-(\d+)$/) {
		return $cb->({ items => [{ name => cstring($client, 'PLUGIN_QOBUZ_RELEASES'), url => \&composerReleases, passthrough => [$1, $2, $3] }] });
	}

	if ($what =~ /^composer-(\d+)$/) {
		return $cb->({ items => [{ name => cstring($client, 'PLUGIN_QOBUZBROWSER_COMPOSERS'), url => \&composer, passthrough => [$1] }] });
	}

	my ($name, $image, $song, $album, $title, $artist) = $what eq 'favourites' ? () : @{from_json(uri_unescape($what))};
	$n = $args->{params}->{playIndex} unless defined $n;

	$cb->({ items => [
		$album    ? { name => $name, image => $image, type => 'playlist', url => \&Plugins::Qobuz::Plugin::QobuzGetTracks, passthrough => [{ album_id => $album, album_title => $title }] }
		: $artist ? { name => $name, url => \&Plugins::Qobuz::Plugin::QobuzArtist, passthrough => [{ artistId => $artist }] }
		: { name => cstring($client, 'PLUGIN_QOBUZ_USER_FAVORITES'), url => \&favourites, passthrough => [$name, $song, $n] }
	] });
}

# Qobuz's My Favourites, each row with its own address. For a song: the songs, it at the place it had ($n), as playing one plays them all.
sub favourites {
	my ($client, $cb, $args, $name, $song, $n) = @_;

	Plugins::Qobuz::Plugin::QobuzUserFavorites($client, sub {
		my $feed = shift;
		foreach my $list (map { $_->{items} } @{$feed->{items}}) {
			for my $i (0 .. $#$list) {
				my $row = $list->[$i];
				my $ids = [ $row->{name}, $row->{image}, $row->{play}, @{($row->{passthrough} || [{}])->[0]}{qw(album_id album_title artistId)} ];
				$row->{extid} = '0-' . uri_escape(to_json($ids), '^A-Za-z0-9') . ($row->{play} ? ".$i" : '') if grep { $_ } @$ids[2 .. 5];
			}
		}
		return $cb->($feed) if !$song;

		my @songs = grep { $_->{play} } map { @{$_->{items}} } @{$feed->{items}};
		push @songs, { name => $name, url => $song, play => $song, on_select => 'play', playall => 1 } if !grep { $_->{play} eq $song } @songs;
		my ($at) = grep { $songs[$_]->{play} eq $song } 0 .. $#songs;
		$at < $n ? unshift(@songs, ({}) x ($n - $at)) : push(@songs, splice(@songs, 0, $at - $n));
		$cb->({ items => \@songs });
	}, $args);
}

sub getDisplayName { 'PLUGIN_QOBUZBROWSER' }

1;

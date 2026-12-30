package Plugins::QobuzBrowser::Plugin;

# Qobuz Browser: the Qobuz plugin's catalogue as a page inside Material Skin (6.5.1+). Every Qobuz read is the Qobuz
# plugin's own (its `qobuz items` menus, its login, its cache), but for lists in chosen genres (HomeExtras.pm). This plugin
# gives Material the page (page.js), its own app entry that opens it, Home shelves whose taps open it, and Qobuz's favourites
# with addresses that don't move (favourites). Tapping Qobuz itself still gives the Qobuz menu.

use strict;
use base qw(Slim::Plugin::OPMLBased);

use JSON::XS::VersionOneAndTwo;
use URI::Escape qw(uri_escape uri_unescape);

use Slim::Control::Request;
use Slim::Utils::Log;
use Slim::Utils::PluginManager;
use Slim::Utils::Prefs;
use Slim::Utils::Strings qw(cstring);

use Plugins::QobuzBrowser::Settings;

# The last Qobuz plugin release the page was checked against (its menus are read by row text and order).
use constant QOBUZ_TESTED => '3.7.6';

# How many times a label's releases are asked for, 200 at a time (labelReleases).
use constant LABEL_READS => 5;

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


	Plugins::QobuzBrowser::Settings->new() if main::WEBUI;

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

	# The page: loaded into Material's own page (plain subs: called as functions). It opens when Material opens this
	# plugin's menu or one of its Home shelves' items.
	# Material before 6.5.1 can't load the page: no shelves either (they would be Qobuz's own again).
	return unless Plugins::MaterialSkin::Plugin->can('registerPluginJS');
	Plugins::MaterialSkin::Plugin::registerPluginJS('plugins/QobuzBrowser/html/page/page.js?r=' . $class->_pluginDataFor('version'));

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

# The releases of an album's label, without those of the types not wanted ("singles-eps"): the Qobuz plugin's own list of them
# (its QobuzLabel) holds the first 200 of every type, so more is asked for until there are 200 (or no more; at most LABEL_READS
# reads). Its address (favourite, below) holds the album's id and the types: a row's place in it stays right when the settings
# change.
sub labelReleases {
	my ($client, $cb, $args, $albumId, $types) = @_;

	my %hidden = map { $_ => 1 } split(/-/, $types);
	my $api = Plugins::Qobuz::Plugin::getAPIHandler($client);
	my $limit = Plugins::Qobuz::API::Common::QOBUZ_DEFAULT_LIMIT();
	my ($label, @found, %seen, $read);
	my ($offset, $reads) = (0, 0);

	my $done = sub {
		undef $read;	# (it holds itself)
		splice(@found, $limit) if @found > $limit;
		$cb->({ items => [ map { Plugins::Qobuz::Plugin::_albumItem($client, $_) } @found ] });
	};

	$read = sub {
		$reads++;
		# (the first read is the Qobuz plugin's own, and shares its cache)
		$api->_get('label/get', sub {
			my $result = shift;
			my $albums = ref $result && ref $result->{albums} ? $result->{albums} : {};
			my @page = @{$albums->{items} || []};
			my @new = grep { !$seen{$_->{id}}++ } @page;

			push @found, @{Plugins::Qobuz::API::Common::_precacheAlbum([ grep { !$hidden{releaseType($_)} } @new ]) || []};
			$offset += @page;

			return $done->() if !@new || @found >= $limit || $reads >= LABEL_READS || $offset >= ($albums->{total} || 0);
			$read->();
		}, {
			label_id => $label,
			extra    => 'albums',
			limit    => $limit,
			($offset ? (offset => $offset) : ()),
		});
	};

	$api->getAlbum(sub {
		my $album = shift;
		$label = ref $album && ref $album->{label} && $album->{label}->{id};
		$label ? $read->() : $done->();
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
# label's releases have such an address too ("label-<an album's id>-<types not wanted>").
sub favourite {
	my ($client, $cb, $args, $what, $n) = @_;

	if ($what =~ /^label-(\w+)-([a-z-]+)$/) {
		return $cb->({ items => [{ name => cstring($client, 'PLUGIN_QOBUZ_LABEL'), url => \&labelReleases, passthrough => [$1, $2] }] });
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

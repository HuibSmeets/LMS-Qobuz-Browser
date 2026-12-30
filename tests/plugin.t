# The plugin's Perl, run without LMS: stand-ins for what it uses of LMS, Material and the Qobuz plugin.
use strict;
use warnings;
use Test::More;
use FindBin;
use File::Temp;

our (@RAW, @SENT, $DIR, %PREF, %DISPATCH, @EXEC, $SIGNAL, @QFEED, @ASK, %API);

BEGIN {
	$SIGNAL = 0;
	$INC{$_} = 'stand-in' for qw(Slim/Plugin/OPMLBased.pm Slim/Web/Settings.pm Slim/Web/HTTP.pm Slim/Web/Pages.pm Slim/Control/Request.pm Slim/Utils/Log.pm
		Slim/Utils/Prefs.pm Slim/Utils/PluginManager.pm Slim/Utils/Strings.pm JSON/XS/VersionOneAndTwo.pm URI/Escape.pm
		Plugins/Qobuz/Plugin.pm Plugins/Qobuz/HomeExtras.pm);
	our $DIR = File::Temp->newdir;
	our @SENT;

	package main; sub WEBUI () {1} sub INFOLOG () {0}
	package Slim::Plugin::OPMLBased; sub initPlugin { }
	package Slim::Web::Pages; sub addRawFunction { @main::RAW = @_[1, 2] }
	package Slim::Web::HTTP; sub sendStreamingFile { push @main::SENT, [ @_[2, 3] ] } sub closeHTTPSocket { }
	package Slim::Web::HTTP::CSRF; sub protectName { $_[1] } sub protectURI { $_[1] }
	package Slim::Web::Settings; sub new { }
	sub handler { my ($c, $client, $p) = @_; my ($prefs, @names) = $c->prefs; if ($p->{saveSettings}) { $prefs->set($_, $p->{"pref_$_"}) for @names } $c->beforeRender($p); $p }
	package Slim::Control::Request;
	sub addDispatch { $main::DISPATCH{join ' ', @{$_[0]}} = $_[1] }
	sub executeRequest { my ($client, $cmd, $cb) = @_; push @main::EXEC, $cmd; $cb->(bless({ r => { item_loop => [ {}, { icon => 'own' } ] } }, __PACKAGE__)) }
	sub client { 'cl' } sub setStatusProcessing { } sub getParam { $_[0]{p}{$_[1]} } sub getResults { $_[0]{r} } sub addResult { $_[0]{r}{$_[1]} = $_[2] } sub setStatusDone { $_[0]{done}++ }
	package StandIn; our $AUTOLOAD; sub is_info { 0 } sub AUTOLOAD { }
	package Slim::Utils::Log; sub addLogCategory { bless {}, 'StandIn' }
	sub import { no strict 'refs'; my $p = caller; *{"${p}::logger"} = sub { bless {}, 'StandIn' } }
	package Prefs; sub init { my ($s, $h) = @_; exists $main::PREF{$_} or $main::PREF{$_} = $h->{$_} for keys %$h } sub get { $main::PREF{$_[1]} } sub set { $main::PREF{$_[1]} = $_[2] }
	package Slim::Utils::Prefs; sub dir { "$main::DIR" } sub preferences { bless {}, 'Prefs' }
	sub import { no strict 'refs'; my $p = caller; *{"${p}::preferences"} = \&preferences }
	package Slim::Utils::Strings; sub import { no strict 'refs'; my $p = caller; *{"${p}::cstring"} = sub { $_[1] } }
	package JSON::XS::VersionOneAndTwo; sub import { no strict 'refs'; my $p = caller; *{"${p}::$_"} = sub { } for qw(to_json from_json) }
	package URI::Escape; sub import { no strict 'refs'; my $p = caller; *{"${p}::uri_escape"} = sub { my $t = shift; $t =~ s/([^A-Za-z0-9._~-])/sprintf '%%%02X', ord $1/ge; $t }; *{"${p}::uri_unescape"} = sub { my $t = shift; $t =~ s/%([0-9A-F]{2})/chr hex $1/gie; $t } }
	package Plugins::MaterialSkin::Plugin; sub signalHomeExtraUpdate { $main::SIGNAL++ }
	package Plugins::MaterialSkin::HomeExtraBase; sub initPlugin { my ($c, %a) = @_; no strict 'refs'; my $t = $a{tag}; *{"${c}::tag"} = sub { $t }; *{"${c}::feed"} = sub { $a{feed} } }
	package Plugins::Qobuz::HomeExtraBase; our @ISA = ('Plugins::MaterialSkin::HomeExtraBase'); sub handleExtra { push @main::EXEC, 'original'; $_[2]->({}) }
	package Plugins::Qobuz::Plugin;
	sub _pluginDataFor { 'qobuz.png' } sub getAPIHandler { bless {}, 'API' } sub _albumItem { +{ name => $_[1]{id} } }
	sub handleFeed { push @main::QFEED, $_[2]{params}{menu}; $_[1]->({ items => [] }) }
	sub QobuzArtist { my ($client, $cb, $p, $args) = @_; $cb->({ items => [ { name => 'PLUGIN_QOBUZ_RELEASES', url => 'search' }, { name => 'SONGS' }, { name => "artist $args->{artistId}" } ] }) }
	package Plugins::Qobuz::API::Common; sub isClassique { $_[0]{classical} } sub QOBUZ_DEFAULT_LIMIT { 200 } sub QOBUZ_EDITORIAL_EXPIRY { 1 } sub _precacheAlbum { [ @{$_[0]} ] }
	package API;
	sub getGenres { $_[1]->({ genres => { items => [ { id => 10, name => 'Klassiek' }, { id => 7, name => 'Soul/Funk/R&B' }, { id => 80, name => 'Jazz' } ] } }) }
	sub getAlbum { $_[1]->($main::API{noAlbum} ? undef : { label => { id => 77 }, %{$main::API{album} || {}} }) }
	sub getArtist { $_[1]->($main::API{artist}) }
	# a label of $API{total} releases, a single every $API{every}th place but its multiples
	sub _get {
		my ($s, $url, $cb, $p) = @_;
		push @main::ASK, { url => $url, %$p };
		return $cb->({ albums => { items => [ { id => 'g' } ] } }) if $url eq 'album/getFeatured';
		return $cb->() if $main::API{fail};
		return $cb->({ albums => { total => 900, offset => $main::API{stuck} ? 0 : $p->{offset} || 0, items => [ map { +{ id => $_, tracks_count => $_ % 3 ? 9 : 1, ai_generated => $_ == 1 } } ($p->{offset} || 0) .. ($p->{offset} || 0) + 5 ] } }) if $url eq 'artist/get';
		my $from = $main::API{repeats} ? 0 : $p->{offset} || 0;
		my $to = $from + 199 < $main::API{total} - 1 ? $from + 199 : $main::API{total} - 1;
		$cb->({ albums => { total => $main::API{total}, items => [ map { +{ id => $_, tracks_count => $_ % $main::API{every} ? 1 : 12, duration => 100 } } $from .. $to ] } });
	}
}

# (LMS has the plugin's folder in Plugins/)
my $inc = File::Temp->newdir;
mkdir "$inc/Plugins";
symlink "$FindBin::Bin/../QobuzBrowser", "$inc/Plugins/QobuzBrowser" or die $!;
unshift @INC, "$inc";
require Plugins::QobuzBrowser::Plugin;
require Plugins::QobuzBrowser::HomeExtras;
Plugins::QobuzBrowser::Plugin->initPlugin;
Plugins::QobuzBrowser::HomeExtras->initPlugin;

sub command { my ($name, %p) = @_; my $r = bless { p => \%p, r => {} }, 'Slim::Control::Request'; $DISPATCH{"qobuzbrowser $name"}[3]->($r); $r }

subtest 'Home shelves follow the genres' => sub {
	my $shelf = 'Plugins::QobuzBrowser::HomeNewReleases';
	my $res;
	my $draw = sub { @EXEC = (); $shelf->handleExtra('cl', sub { $res = shift }, { index => 0, quantity => 20, features => 'f' }); $EXEC[0] };
	is $draw->(), 'original', 'none picked: as Qobuz has it';
	is command('homegenres', genres => 'Klassiek|Soul/Funk/R&B')->{done}, 1, 'picked';
	is $SIGNAL, 1, 'Home told';
	command('homegenres', genres => 'Klassiek|Soul/Funk/R&B');
	is $SIGNAL, 1, 'the same again: not told';
	is_deeply $draw->(), [ 'QobuzBrowserExtrasnew-releases-full', 'items', 0, 20, 'menu:1', 'genres:Klassiek|Soul/Funk/R&B', 'features:f' ], 'asked for in them';
	is_deeply [ map { $_->{icon} } @{$res->{item_loop}} ], [ 'qobuz.png', 'own' ], 'icons';
	@ASK = ();
	my $feed;
	$shelf->feed->('cl', sub { $feed = shift }, { params => { genres => 'Klassiek|Soul/Funk/R&B' } });
	is $ASK[0]{genre_ids}, '10,7', 'both ids';
	is $feed->{query}{genres}, 'Klassiek|Soul/Funk/R&B', 'its rows keep them';
	$shelf->feed->('cl', sub { }, { params => { item_id => 3 } });
	is $QFEED[-1], 'home_heroes_new-releases-full', 'a tile of an unfiltered shelf: that list';
	command('homegenres', genres => '');
	is $draw->(), 'original', 'all genres again';
};

subtest 'settings' => sub {
	my $S = 'Plugins::QobuzBrowser::Settings';
	is_deeply command('settings')->{r}, { artistHidden => '', albumHidden => 'credits|qobuz', hiresOnCovers => 0, blurredSides => 0 }, 'as they start';
	$S->handler(undef, { saveSettings => 1, pref_blurredSides => 1, pref_albumCredits => 1, map { ("pref_artist$_" => 1) } qw(Albums Eps Similar) });
	is_deeply command('settings')->{r}, { artistHidden => 'latest|songs|singles', albumHidden => 'composers|label|booklet|qobuz', hiresOnCovers => 0, blurredSides => 1 }, 'saved, a box not ticked too';
	$S->handler(undef, {});
	is command('settings')->{r}{artistHidden}, 'latest|songs|singles', 'opening the page changes nothing';
};

subtest 'release types' => sub {
	my $t = sub { Plugins::QobuzBrowser::Plugin::releaseType({ tracks_count => $_[0], duration => $_[1] }) };
	is $t->(3, 1799), 'singles', 'three tracks';
	is $t->(3, 1800), 'albums', 'three long ones';
	is $t->(4, 900), 'eps', 'four tracks';
	is $t->(7, 900), 'albums', 'seven tracks';
	is $t->(undef, undef), '', 'not known';
};

subtest "a label's releases" => sub {
	my $list = sub {
		my ($address, %api) = @_;
		%API = (total => 1000, every => 2, %api);
		@ASK = ();
		my ($top, $feed);
		Plugins::QobuzBrowser::Plugin::handleFeed('cl', sub { $top = shift }, { params => { item_id => "0-label-xyz9-$address.3" } });
		my $item = $top->{items}[0];
		$item->{url}->('cl', sub { $feed = shift }, {}, @{$item->{passthrough}});
		return [ map { $_->{name} } @{$feed->{items}} ];
	};
	my $got = sub { my $l = $list->(@_); scalar(@$l) . ' in ' . scalar(@ASK) };
	is $got->('none-0'), '200 in 1', 'a batch, one read';
	ok !exists $ASK[0]{offset}, "the first read as the Qobuz plugin's";
	is $list->('none-400')->[0], 400, 'a later one from its place';
	is $ASK[0]{offset}, 400, 'asked for from there';
	is $got->('singles-0'), '100 in 1', 'a type left out: no more reads for it';
	is $got->('eps-singles-200', every => 100), '2 in 1', 'two types left out';
	is $got->('none-800', total => 850), '50 in 1', 'the last one';
	is $got->('none-0', fail => 1), '0 in 1', 'no answer';
	is $got->('none-0', noAlbum => 1), '0 in 0', 'no album';
	%API = (total => 1234, every => 2);
	is command('labeltotal', album => 'xyz9')->{r}{total}, 1234, 'how many there are';
	%API = (fail => 1);
	is command('labeltotal', album => 'xyz9')->{r}{total}, 0, 'not known';
};

subtest "a label's page" => sub {
	my $page = sub {
		%API = (every => 2, @_);
		@ASK = ();
		my ($top, $feed);
		Plugins::QobuzBrowser::Plugin::handleFeed('cl', sub { $top = shift }, { params => { item_id => '0-labelpage-xyz9.0' } });
		my $item = $top->{items}[0];
		$item->{url}->('cl', sub { $feed = shift }, {}, @{$item->{passthrough}});
		return [ map { $_->{name} } @{$feed->{items}[0]{items}} ];
	};
	local $PREF{groupReleases} = 1;
	is_deeply $page->(total => 4), [ 'ALBUMS (2)', 0, 2, 'RELEASE_TYPE_SINGLES (2)', 1, 3 ], 'its releases, by type';
	is scalar(@ASK), 1, 'one read';
	is_deeply $page->(total => 4, fail => 1), [], 'no answer';
	is_deeply $page->(noAlbum => 1), [], 'no album';
};

subtest "a label's own image and text" => sub {
	my $dir = "$DIR/qobuzbrowser/labels";
	ok -d $dir, 'the folder is made';
	my $put = sub { my ($name, $text) = @_; open(my $fh, '>', "$dir/$name") or die $!; print $fh $text };
	my $info = sub { my ($name, $lang) = @_; my $r = command('labelinfo', name => $name, lang => $lang); is $r->{done}, 1, 'answered'; $r->{r} };
	is_deeply $info->('Deutsche Grammophon (DG)', 'nl'), {}, 'none';

	$put->('Deutsche Grammophon (DG).PNG', 'x');
	$put->('deutsche grammophon.md', "\xEF\xBB\xBFFor \xC3\xA9veryone");
	$put->('Deutsche Grammophon.nl.md', 'Voor ons');
	my $dg = $info->('Deutsche Grammophon (DG)', 'NL');
	like $dg->{image}, qr{^/plugins/QobuzBrowser/labels/Deutsche%20Grammophon%20%28DG%29\.PNG\?t=\d+$}, 'its image';
	is $dg->{text}, 'Voor ons', 'the text in the language of the page';
	is $info->('Deutsche Grammophon (DG)', 'de')->{text}, "For \x{e9}veryone", 'another language: the one for any';
	is $info->('Deutsche Grammophon (DG)')->{text}, "For \x{e9}veryone", 'no language known';

	$put->('ECM.en.md', 'English'); $put->('ECM.de.md', 'Deutsch');
	is $info->('ECM', 'nl')->{text}, 'English', 'no text for any: English';
	is $info->('ECM', 'de')->{text}, 'Deutsch', 'or its own';
	is_deeply $info->('ECM Records', 'nl'), {}, 'another label';
	$put->("Disques Fran\xC3\xA7ais - Go.jpg", 'x');
	ok $info->("Disques Fran\x{e7}ais / Go!", 'nl')->{image}, 'characters a file cannot have, accents';
	$put->("Cafe\xCC\x81.webp", 'x');
	ok $info->("Caf\xC3\xA9", 'nl')->{image}, "a Mac's way of writing them";
	$put->('Empty.md', " \n");
	is_deeply $info->('Empty', 'nl'), {}, 'an empty text';
	is_deeply $info->($_, 'nl'), {}, 'no name' for undef, '', '(DG)', '!!!';

	{
		package Web; sub new { bless { path => $_[1] }, $_[0] } sub connected { 1 } sub request { $_[0] } sub uri { $_[0] } sub path { $_[0]{path} }
		sub code { $_[0]{code} = $_[1] } sub header { } sub content_type { } sub content { } sub send_response { }
	}
	my $get = sub { @SENT = (); my $w = Web->new(shift); $RAW[1]->($w, $w); [ $w->{code}, map { @$_ } @SENT ] };
	like 'plugins/QobuzBrowser/labels/x.png', $RAW[0], 'its address';
	is_deeply $get->('/plugins/QobuzBrowser/labels/Deutsche%20Grammophon%20%28DG%29.PNG'), [ 200, 'image/png', "$dir/Deutsche Grammophon (DG).PNG" ], 'the image itself';
	$put->('../secret.png', 'x');
	is_deeply $get->("/plugins/QobuzBrowser/labels/$_"), [404], "not $_" for 'none.png', 'ECM.en.md', '..%2Fsecret.png', '', '..';
};

subtest 'composers' => sub {
	my $by = sub { my ($id, $name) = @_; +{ composer => { id => $id, name => $name } } };
	my $of = sub { %API = @_; my $r = command('composers', album => 'xyz'); is $r->{done}, 1, 'answered'; [ map { "$_->{id} $_->{name}" } @{$r->{r}{composers}} ] };
	my @tracks = ($by->(1, 'Clara Schumann'), $by->(2, 'Robert Schumann'), $by->(1, 'Clara Schumann'), {}, $by->(0, 'Nobody'), $by->(3, 'robert schumann'), $by->(4, 'Traditional'));
	is_deeply $of->(album => { classical => 1, tracks => { items => \@tracks } }), [ '1 Clara Schumann', '2 Robert Schumann', '4 Traditional' ], 'each once, in order';
	is_deeply $of->(album => { classical => 0, tracks => { items => \@tracks } }), [], 'not of another album';
	is_deeply $of->(noAlbum => 1), [], 'no album';
};

subtest "a composer's page" => sub {
	my $page = sub {
		%API = (artist => shift);
		my ($top, $feed);
		Plugins::QobuzBrowser::Plugin::handleFeed('cl', sub { $top = shift }, { params => { item_id => '0-composer-42.0' } });
		my $item = $top->{items}[0];
		$item->{url}->('cl', sub { $feed = shift }, {}, @{$item->{passthrough}});
		return $feed->{items};
	};
	my $albums = { albums => { items => [ { id => 's', tracks_count => 1 }, { id => 'a', tracks_count => 9 }, { id => 'b', tracks_count => 9 }, { id => 'ai', tracks_count => 9, ai_generated => 1 }, { id => 'q' } ] } };
	local @PREF{qw(groupReleases hideAI)} = (1, 1);
	my $rows = $page->($albums);
	is $rows->[2]{name}, 'artist 42', "the rest is the Qobuz plugin's";
	is_deeply [ map { $_->{name} } @{$rows->[0]{items}} ], [ 'ALBUMS (3)', 'a', 'b', 'q', 'RELEASE_TYPE_SINGLES (1)', 's' ], 'all releases, by type';
	ok !exists $rows->[0]{url}, 'in place of its search';
	$PREF{groupReleases} = 0;
	is_deeply [ map { $_->{name} } @{$page->($albums)->[0]{items}} ], [qw(a b q s)], 'not grouped';
	is $page->({ albums => { items => [] } })->[0]{url}, 'search', "none: the Qobuz plugin's";
	is $page->(undef)->[0]{url}, 'search', 'no answer';
};

subtest "a composer's releases, on" => sub {
	my $list = sub {
		my ($address, %api) = @_;
		%API = %api;
		@ASK = ();
		my ($top, $feed);
		Plugins::QobuzBrowser::Plugin::handleFeed('cl', sub { $top = shift }, { params => { item_id => "0-releases-42-$address.3" } });
		my $item = $top->{items}[0];
		$item->{url}->('cl', sub { $feed = shift }, {}, @{$item->{passthrough}});
		return join ',', map { $_->{name} } @{$feed->{items}};
	};
	local $PREF{hideAI} = 1;
	is $list->('eps-singles-0'), '2,4,5', 'albums only, none the Qobuz plugin hides';
	is_deeply [ @{$ASK[0]}{qw(url artist_id limit)} ], [ 'artist/get', 42, 200 ], "the Qobuz plugin's own read";
	ok !exists $ASK[0]{offset}, 'from the start';
	is $list->('albums-eps-600'), '600,603', 'singles, from their place';
	is $ASK[0]{offset}, 600, 'asked for from there';
	is $list->('none-200', stuck => 1), '', 'Qobuz giving the first ones again: none';
	is $list->('none-0', fail => 1), '', 'no answer';
	%API = ();
	is command('composertotal', id => 42)->{r}{total}, 900, 'how many there are';
};

subtest 'addresses' => sub {
	my $top;
	Plugins::QobuzBrowser::Plugin::handleFeed('cl', sub { $top = shift }, { params => { item_id => '0-favourites.1' } });
	is $top->{items}[0]{name}, 'PLUGIN_QOBUZ_USER_FAVORITES', 'favourites';
};

done_testing;

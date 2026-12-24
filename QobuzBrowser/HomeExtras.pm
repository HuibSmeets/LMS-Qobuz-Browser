package Plugins::QobuzBrowser::HomeExtras;

# Material Skin Home shelves for the Qobuz page: the four lists of the page's Discover, read through the Qobuz plugin's
# own feed exactly as its own shelves are (plugin-Qobuz HomeExtras.pm: menu "home_heroes_<list>", the same reads and
# cache). Each shelf has its own tag (QobuzBrowserExtras<list>), so a tap on one of its tiles reaches Material as that
# tag's command, which the page catches to open the album itself. Material draws the shelves in its own look; their
# titles are the Qobuz plugin's own strings (every language it has), told apart from its shelves by this plugin's icon.

use strict;

use Slim::Utils::Log;
use Plugins::Qobuz::Plugin;

my $log = logger('plugin.qobuzbrowser');

sub initPlugin {
	Plugins::QobuzBrowser::HomeNewReleases->initPlugin();
	Plugins::QobuzBrowser::HomeBestsellers->initPlugin();
	Plugins::QobuzBrowser::HomePress->initPlugin();
	Plugins::QobuzBrowser::HomePicks->initPlugin();

	main::INFOLOG && $log->is_info && $log->info('Registered Home shelves for Qobuz Browser');
}

1;

package Plugins::QobuzBrowser::HomeBase;

use base qw(Plugins::MaterialSkin::HomeExtraBase);

use constant ICON => 'plugins/QobuzBrowser/html/images/QobuzBrowserIcon_svg.png';

sub initPlugin {
	my ($class, %args) = @_;

	my $list = $args{list};

	$class->SUPER::initPlugin(
		feed  => sub { handleFeed($list, @_) },
		tag   => "QobuzBrowserExtras${list}",
		extra => {
			title => $args{title},
			icon  => ICON,
			needsPlayer => 1,
		}
	);
}

sub handleFeed {
	my ($list, $client, $cb, $args) = @_;

	$args->{params}->{menu} = "home_heroes_${list}";

	Plugins::Qobuz::Plugin::handleFeed($client, $cb, $args);
}

# A tile with no cover: the Qobuz icon, as on Qobuz's own shelves.
sub handleExtra {
	my ($class, $client, $cb, $count) = @_;

	$class->SUPER::handleExtra($client, sub {
		my $results = shift;

		my $icon = Plugins::Qobuz::Plugin->_pluginDataFor('icon');
		foreach (@{$results->{item_loop} || []}) {
			$_->{icon} ||= $icon;
		}

		$cb->($results);
	}, $count);
}

1;

package Plugins::QobuzBrowser::HomeNewReleases;
use base qw(Plugins::QobuzBrowser::HomeBase);
sub initPlugin { shift->SUPER::initPlugin(title => 'PLUGIN_QOBUZ_NEW_RELEASES', list => 'new-releases-full') }
1;

package Plugins::QobuzBrowser::HomeBestsellers;
use base qw(Plugins::QobuzBrowser::HomeBase);
sub initPlugin { shift->SUPER::initPlugin(title => 'PLUGIN_QOBUZ_BESTSELLERS', list => 'best-sellers') }
1;

package Plugins::QobuzBrowser::HomePress;
use base qw(Plugins::QobuzBrowser::HomeBase);
sub initPlugin { shift->SUPER::initPlugin(title => 'PLUGIN_QOBUZ_PRESS', list => 'press-awards') }
1;

package Plugins::QobuzBrowser::HomePicks;
use base qw(Plugins::QobuzBrowser::HomeBase);
sub initPlugin { shift->SUPER::initPlugin(title => 'PLUGIN_QOBUZ_EDITOR_PICKS', list => 'editor-picks') }
1;

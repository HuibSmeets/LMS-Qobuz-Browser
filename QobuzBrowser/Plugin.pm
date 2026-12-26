package Plugins::QobuzBrowser::Plugin;

# Qobuz Browser: the Qobuz plugin's catalogue as a page inside Material Skin (6.5.1+). Every Qobuz read is the Qobuz
# plugin's own (its `qobuz items` menus, its login, its cache), but for lists in chosen genres (HomeExtras.pm): this plugin
# only gives Material the page (page.js), its own app entry that opens it, and Home shelves whose taps open it. Tapping
# Qobuz itself still gives the Qobuz menu.

use strict;
use base qw(Slim::Plugin::OPMLBased);

use Slim::Utils::Log;
use Slim::Utils::PluginManager;
use Slim::Utils::Strings qw(cstring);

# The last Qobuz plugin release the page was checked against (its menus are read by row text and order).
use constant QOBUZ_TESTED => '3.7.6';

my $log = Slim::Utils::Log->addLogCategory({
	category     => 'plugin.qobuzbrowser',
	defaultLevel => 'WARN',
	description  => 'PLUGIN_QOBUZBROWSER',
});

sub initPlugin {
	my $class = shift;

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

# What Material shows under the page, and every other skin or app shows instead of it: why there is no page. Asked for
# genres (by the page only): Qobuz's playlists in them.
sub handleFeed {
	my ($client, $cb, $args) = @_;

	return Plugins::QobuzBrowser::HomeBase::genrePlaylists($client, $cb, $args) if $args->{params}->{genres};

	my $why = Slim::Utils::PluginManager->isEnabled('Plugins::Qobuz::Plugin') ? 'PLUGIN_QOBUZBROWSER_NEEDS_MATERIAL' : 'PLUGIN_QOBUZBROWSER_NEEDS_QOBUZ';

	$cb->({ items => [{ name => cstring($client, $why), type => 'text' }] });
}

sub getDisplayName { 'PLUGIN_QOBUZBROWSER' }

1;

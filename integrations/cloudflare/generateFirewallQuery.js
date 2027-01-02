const { MAIN } = require('../../../config.js');

module.exports = zoneTag => {
	if (!zoneTag) throw new Error('zoneTag is null or undefined');

	const variables = {
		zoneTag,
		filter: {
			datetime_geq: new Date(Date.now() - (MAIN.CLOUDFLARE_TIME_RANGE || 12 * 60 * 60 * 1000)).toISOString(),
			AND: [
				{ action_neq: 'allow' },
				{ action_neq: 'skip' },
				// Log-only rules take no action and often match ordinary traffic (e.g. managed rules covering /_next/image)
				{ action_neq: 'log' },
				// Issuing a challenge is not evidence of abuse: it is shown to anyone a rule is unsure about, including real visitors
				{ action_neq: 'challenge' },
				{ action_neq: 'jschallenge' },
				{ action_neq: 'managed_challenge' },
				{ action_neq: 'challenge_solved' },
				{ action_neq: 'challenge_failed' },
				{ action_neq: 'challenge_bypassed' },
				{ action_neq: 'jschallenge_solved' },
				{ action_neq: 'jschallenge_failed' },
				{ action_neq: 'jschallenge_bypassed' },
				{ action_neq: 'managed_challenge_skipped' },
				{ action_neq: 'managed_challenge_non_interactive_solved' },
				{ action_neq: 'managed_challenge_interactive_solved' },
				{ action_neq: 'managed_challenge_bypassed' },
				// Cloudflare sets a category only for bots it has verified (by IP range, reverse DNS or signature). Blocking one is the zone's policy, not evidence of abuse
				{ verifiedBotCategory: '' },
			],
		},
	};

	return { query: `
query ListFirewallEvents($zoneTag: string, $filter: FirewallEventsAdaptiveFilter_InputObject) {
  viewer {
    zones(filter: { zoneTag: $zoneTag }) {
      firewallEventsAdaptive(
        filter: $filter,
        limit: ${MAIN.CLOUDFLARE_EVENTS_LIMIT || 3000},
        orderBy: [datetime_DESC]
      ) {
        action
        clientASNDescription
        clientAsn
        clientCountryName
        clientIP
        clientRequestHTTPHost
        clientRequestHTTPMethodName
        clientRequestHTTPProtocol
        clientRequestPath
        clientRequestQuery
        datetime
        rayName
        ruleId
        source
        userAgent
      }
    }
  }
}`, variables };
};
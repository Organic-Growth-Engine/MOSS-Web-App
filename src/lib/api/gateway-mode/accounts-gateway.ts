/** accounts-service in gateway mode: one account per platform, set up by the gateway's credentials. */
import { gateway, type GatewayPlatform } from "@/lib/api/gateway"
import { workspaceFor } from "@/lib/api/mocks/db"
import { fail } from "@/lib/api/mocks/util"
import type { AccountsService } from "@/lib/api/services/accounts-service"
import type { SocialAccount } from "@/lib/api/types"
import { platformMeta } from "@/config/platforms"

const accountTypes: Record<GatewayPlatform, string> = {
  instagram: "Professional account",
  facebook: "Facebook Page",
  x: "X account",
}

/** The gateway doesn't expose handles, so accounts go by their platform's name. */
const toAccount = (platform: GatewayPlatform, healthy: boolean): SocialAccount => ({
  id: `acc_${platform}`,
  platform,
  handle: platformMeta[platform].name,
  displayName: platformMeta[platform].name,
  accountType: accountTypes[platform],
  audience: 0,
  audienceLabel: "followers",
  status: healthy ? "connected" : "not_connected",
  isDefault: true,
  isAddOn: false,
  connectedBy: null,
  connectedAt: null,
  authorizationExpiresAt: null,
  permissions: ["Create and publish content"],
})

/** Refreshes the workspace's accounts from the gateway. */
export async function syncAccounts(workspaceId: string) {
  const { data } = await workspaceFor(workspaceId)
  const platforms = await gateway.platforms()
  const healthy = await Promise.all(platforms.map(gateway.isHealthy))
  data.accounts = platforms.map((p, i) => toAccount(p, healthy[i]))
  return data.accounts
}

const managed = () =>
  fail("INVALID_STATE", "Accounts are set by the credentials in the End-Services gateway, so they can't be changed here.")

export const accountsGateway: AccountsService = {
  async listSocialAccounts(id, { platform, status } = {}) {
    const accounts = await syncAccounts(id)
    return {
      data: accounts.filter((a) => (!platform || a.platform === platform) && (!status?.length || status.includes(a.status))),
    }
  },
  async getSocialAccount(id, accountId) {
    const account = (await syncAccounts(id)).find((a) => a.id === accountId)
    return account ?? fail("NOT_FOUND", "Account not found.")
  },
  startConnection: managed,
  reconnect: managed,
  disconnect: managed,
}

---
sidebar_position: 1
sidebar_label: Setup & General
title: Troubleshooting - Setup & General Issues
description: Solutions for common CloudRift issues including instance deployment problems, SSH connectivity, billing questions, and account setup.
keywords: [CloudRift troubleshooting, SSH issues, instance deployment, billing, account setup, connection problems]
---

# Setup & General Issues

## Instance Deployment Issues

### Instance disappears immediately after creation

Your instance appears briefly then deactivates within seconds.

**Possible causes:**
- The host node's GPUs may have encountered a hardware issue (e.g., GPU falling off the PCIe bus).
- The selected GPU type may be fully rented with no available nodes.

**Solutions:**
1. **Try a different provider** — In the GPU selection dropdown (Step 2 of rental), select a different provider or datacenter.
2. **Try again** — The issue may be transient. Wait a moment and retry.
3. If the problem persists, contact support on [Discord](https://discord.gg/u8YZZJXdnr).

### Instance stuck on "Initializing"

The instance stays in "Initializing" state for an extended period (30+ minutes).

**Solutions:**
1. Wait up to 10 minutes — some configurations take longer to provision.
2. If stuck beyond that, press **Stop** on the instance. You are not charged after pressing stop.
3. Retry creating the instance, potentially with a different provider.
4. Contact support if it keeps happening.

### Instance stuck on "Deactivating"

After pressing stop, the instance remains in "Deactivating" state.

**What to know:**
- Billing stops at the moment you press the stop button, not when deactivation completes.
- If the instance remains stuck, contact support to force-terminate it.

---

## SSH Connection Issues

### Cannot SSH into a new instance

**Common causes and fixes:**

1. **Wrong SSH key type** — Make sure you paste your **public** key (not private key) when adding SSH keys to your account. The public key typically starts with `ssh-rsa`, `ssh-ed25519`, or similar.

2. **PuTTY key format** — PuTTY uses a different key format. Generate keys with `ssh-keygen` instead and paste the public key, or use password-based authentication.

3. **Password-based auth** — If SSH keys aren't working, try deploying without selecting an SSH key. You'll receive password credentials to connect with.

4. **Proxy or VPN interference** — If you see "Connection closed by ... port 22", try disabling any proxy or VPN applications.

5. **Instance not fully provisioned** — Ensure the instance shows "Ready" status before attempting to connect.

### SSH session disconnects after idle period

Sessions may drop after 10-15 minutes of inactivity.

**Solution:** Configure SSH keepalive in your SSH client config (`~/.ssh/config`):

```
Host *
    ServerAliveInterval 60
    ServerAliveCountMax 3
```

This sends a keepalive packet every 60 seconds to maintain the connection.

### VM becomes unreachable during use

If your instance shows "Ready" but SSH and services become unreachable:

1. Try the **Reboot** button in the CloudRift Console.
2. If reboot doesn't respond, stop and recreate the instance.
3. Check if your local network or ISP is having issues.
4. Contact support with your instance ID for investigation.

---

## Billing & Account

For how billing works in general, see [Billing and Balance](../features/billing.md).

### Charged for failed deployments

Whether a boot that never finishes is billed depends on why it failed:

- **The platform failed the boot** (for example the node stopped reporting, or the host stopped the VM): you are not billed, and the funds held for the boot are returned.
- **You stopped the instance while it was booting**: you are billed for the time the boot took. Billing stops when you press the **Stop** button.
- **The VM runs your own software and never reports ready** (a custom image, a saved environment, or your own cloud-init): since v0.67.0 the boot is billed when the instance ends. Keep the VM's SSH port reachable so the platform can see that it is up.

If you think a failed deployment was billed by mistake, contact support on [Discord](https://discord.gg/u8YZZJXdnr).

### Rent is refused with "Insufficient balance"

Starting an on-demand instance sets aside 16 minutes of its hourly price for the boot. If your account can't cover that amount, the rent is refused with a `400` "Insufficient balance" error instead of starting an instance that would stop seconds later. Top up your balance and try again. Reservation rentals are not affected.

### Available funds are lower than the balance

Funds set aside for an instance's boot or for a reservation's prepayment are held until the charge posts. A hold doesn't change the balance shown and doesn't appear as a transaction, but the held funds can't be spent on anything else. Through the API, account info lists them as `holds`, and `transactions/list` with `with_holds` shows them next to your transactions.

### Instance stopped on its own

When the balance runs out, running on-demand instances are stopped. Such an instance reports `end_reason: "InsufficientBalance"` in `rift instance list --json` and in the API.

### Billing while a provider's server is unreachable

Since v0.65.0 a rental is not billed while its node isn't reporting to CloudRift: compute, public IP, and attached volumes are all paused from 15 seconds after the node's last report, and billing resumes when the node is back. During the outage the instance shows `unavailable_since` in the API, and start, stop, reboot, pause, and resume are refused rather than queued.

### Card payment asks for 3D Secure

Depending on the email domain of your account, the first card payment or the first time you save a card requires 3D Secure verification with your bank. Auto top-up can't make that first payment, so complete one manual payment first. Password signups from such domains also have to solve a CAPTCHA.

### Requests fail with `429 Too Many Requests`

Logins, signups, password resets, verification emails, and team invites are rate limited. For example, failed password logins and 2FA codes are limited to 10 per 15 minutes per address. The response carries a `Retry-After` header that says how long to wait.

### Card refunds

A card refund appears among your account's transactions and is taken off the balance.

### Negative balance with no active instances

If your balance keeps decreasing with no visible running instances:

- **Check your Volumes** — Persistent volumes continue to be charged even after the associated instance is terminated. Go to the **Volumes** tab and stop any volumes you no longer need.

### Reservation timer doesn't pause when instance is stopped

Reservations are a time commitment — the timer runs continuously regardless of whether the instance is running. This is by design. If you don't need continuous uptime, on-demand (hourly) billing may be a better fit.

### Reservation expired without notification

Currently, there is no automatic notification when a reservation expires. Your instance will automatically switch to on-demand (hourly) pricing. Check your reservations regularly to avoid unexpected charges.

---

## Account Issues

### Google SSO account limitations

If you registered with Google or GitHub, choose the matching option when running `rift configure` to sign in through the browser (requires CLI v0.60.4 or newer). If sign-in still fails, you can:
1. Use the CloudRift Console for management tasks.
2. Use API keys for programmatic access.

### Adding team members

Team members must have an existing CloudRift account before they can be added to your team. Ask them to sign up at [cloudrift.ai](https://cloudrift.ai) first, then add them using their registered email.

### UI not loading or timing out

If the CloudRift Console hangs or fails to load:
1. Try opening the page in a private/incognito browser window.
2. Clear your browser cache and re-login.
3. Ensure JavaScript is enabled (required for billing via Stripe).

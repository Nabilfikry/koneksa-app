<script lang="ts">
	import { page } from '$app/state';
	import * as Sidebar from '$lib/components/ui/sidebar';
	import * as Breadcrumb from '$lib/components/ui/breadcrumb';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import * as Avatar from '$lib/components/ui/avatar';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import KoneksaLogo from '$lib/components/KoneksaLogo.svelte';
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();

	// Determine active role from pathname
	const currentPath = $derived(page.url.pathname);
	const activeRole = $derived.by(() => {
		if (currentPath.includes('/dashboard/mitra')) return 'mitra';
		if (currentPath.includes('/dashboard/pemda')) return 'pemda';
		if (currentPath.includes('/dashboard/admin')) return 'admin';
		return 'umkm';
	});

	const roleConfig = $derived.by(() => {
		switch (activeRole) {
			case 'mitra':
				return {
					name: 'Mitra Industri',
					badge: 'MITRA',
					badgeColor: 'bg-cyan-100 text-cyan-800 border-cyan-300',
					menu: [
						{ label: 'Dashboard', href: '/dashboard/mitra' },
						{ label: 'Direktori UMKM', href: '/dashboard/mitra#direktori' },
						{ label: 'Solusi Digital', href: '/dashboard/mitra#solusi' },
						{ label: 'Proposal Kemitraan', href: '/dashboard/mitra#proposal' }
					]
				};
			case 'pemda':
				return {
					name: 'Pemerintah Daerah',
					badge: 'PEMDA',
					badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-300',
					menu: [
						{ label: 'Dashboard', href: '/dashboard/pemda' },
						{ label: 'Verifikasi UMKM', href: '/dashboard/pemda#verifikasi' },
						{ label: 'Program & Kegiatan', href: '/dashboard/pemda#program' },
						{ label: 'Monitoring Daerah', href: '/dashboard/pemda#monitoring' }
					]
				};
			case 'admin':
				return {
					name: 'Superadmin',
					badge: 'ADMIN',
					badgeColor: 'bg-violet-100 text-violet-800 border-violet-300',
					menu: [
						{ label: 'Dashboard', href: '/dashboard/admin' },
						{ label: 'Manajemen Pengguna', href: '/dashboard/admin#users' },
						{ label: 'Akun Pemda', href: '/dashboard/admin#pemda' },
						{ label: 'Audit Trail', href: '/dashboard/admin#audit' }
					]
				};
			default:
				return {
					name: 'Pelaku UMKM',
					badge: 'UMKM',
					badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-300',
					menu: [
						{ label: 'Dashboard', href: '/dashboard/umkm' },
						{ label: 'Produk & Varian', href: '/dashboard/umkm#produk' },
						{ label: 'Persediaan & Restock', href: '/dashboard/umkm#stok' },
						{ label: 'Transaksi Kasir', href: '/dashboard/umkm#penjualan' },
						{ label: 'Tawaran Kolaborasi', href: '/dashboard/umkm#kemitraan' }
					]
				};
		}
	});
</script>

<Sidebar.Provider>
	<Sidebar.Root collapsible="icon">
		<!-- Sidebar Header with Logo -->
		<Sidebar.Header class="border-b border-sidebar-border p-4">
			<a href="/" class="flex items-center gap-2">
				<KoneksaLogo size="sm" />
			</a>
		</Sidebar.Header>

		<!-- Sidebar Content -->
		<Sidebar.Content>
			<Sidebar.Group>
				<Sidebar.GroupLabel
					class="px-3 text-xs font-bold tracking-wider text-muted-foreground uppercase"
				>
					Navigasi {roleConfig.name}
				</Sidebar.GroupLabel>
				<Sidebar.GroupContent>
					<Sidebar.Menu>
						{#each roleConfig.menu as item}
							<Sidebar.MenuItem>
								<Sidebar.MenuButton isActive={currentPath === item.href}>
									{#snippet child({ props })}
										<a
											href={item.href}
											{...props}
											class="flex w-full items-center gap-2 text-sm font-medium"
										>
											<span>{item.label}</span>
										</a>
									{/snippet}
								</Sidebar.MenuButton>
							</Sidebar.MenuItem>
						{/each}
					</Sidebar.Menu>
				</Sidebar.GroupContent>
			</Sidebar.Group>

			<!-- Quick Role Switcher for Developer Preview -->
			<Sidebar.Group class="mt-auto">
				<Sidebar.GroupLabel class="px-3 text-[11px] font-semibold text-muted-foreground uppercase">
					Ganti Panel Peran
				</Sidebar.GroupLabel>
				<Sidebar.GroupContent>
					<Sidebar.Menu>
						<Sidebar.MenuItem>
							<Sidebar.MenuButton isActive={activeRole === 'umkm'}>
								{#snippet child({ props })}
									<a href="/dashboard/umkm" {...props}>
										<span class="text-xs">Panel UMKM</span>
									</a>
								{/snippet}
							</Sidebar.MenuButton>
						</Sidebar.MenuItem>
						<Sidebar.MenuItem>
							<Sidebar.MenuButton isActive={activeRole === 'mitra'}>
								{#snippet child({ props })}
									<a href="/dashboard/mitra" {...props}>
										<span class="text-xs">Panel Mitra Industri</span>
									</a>
								{/snippet}
							</Sidebar.MenuButton>
						</Sidebar.MenuItem>
						<Sidebar.MenuItem>
							<Sidebar.MenuButton isActive={activeRole === 'pemda'}>
								{#snippet child({ props })}
									<a href="/dashboard/pemda" {...props}>
										<span class="text-xs">Panel Pemda</span>
									</a>
								{/snippet}
							</Sidebar.MenuButton>
						</Sidebar.MenuItem>
						<Sidebar.MenuItem>
							<Sidebar.MenuButton isActive={activeRole === 'admin'}>
								{#snippet child({ props })}
									<a href="/dashboard/admin" {...props}>
										<span class="text-xs">Panel Superadmin</span>
									</a>
								{/snippet}
							</Sidebar.MenuButton>
						</Sidebar.MenuItem>
					</Sidebar.Menu>
				</Sidebar.GroupContent>
			</Sidebar.Group>
		</Sidebar.Content>

		<!-- Sidebar Footer -->
		<Sidebar.Footer class="border-t border-sidebar-border p-3">
			<div class="flex items-center justify-between text-xs text-muted-foreground">
				<span class="truncate">KONEKSA v1.0.0</span>
				<Badge variant="outline" class="text-[10px] uppercase {roleConfig.badgeColor}">
					{roleConfig.badge}
				</Badge>
			</div>
		</Sidebar.Footer>
	</Sidebar.Root>

	<!-- Inset Content Area -->
	<Sidebar.Inset>
		<!-- Top Bar -->
		<header
			class="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border bg-background px-4 lg:px-6"
		>
			<div class="flex items-center gap-3">
				<Sidebar.Trigger class="-ml-1" />
				<div class="h-4 w-px bg-border"></div>
				<Breadcrumb.Root class="hidden sm:block">
					<Breadcrumb.List>
						<Breadcrumb.Item>
							<Breadcrumb.Link href="/">Beranda</Breadcrumb.Link>
						</Breadcrumb.Item>
						<Breadcrumb.Separator />
						<Breadcrumb.Item>
							<Breadcrumb.Link href="/dashboard/umkm">Dashboard</Breadcrumb.Link>
						</Breadcrumb.Item>
						<Breadcrumb.Separator />
						<Breadcrumb.Item>
							<Breadcrumb.Page>{roleConfig.name}</Breadcrumb.Page>
						</Breadcrumb.Item>
					</Breadcrumb.List>
				</Breadcrumb.Root>
			</div>

			<!-- User & Role Status -->
			<div class="flex items-center gap-3">
				<Badge variant="outline" class="text-xs font-semibold {roleConfig.badgeColor}">
					{roleConfig.name}
				</Badge>

				<!-- User Profile Dropdown -->
				<DropdownMenu.Root>
					<DropdownMenu.Trigger>
						{#snippet child({ props })}
							<Button variant="ghost" size="icon" class="h-8 w-8 rounded-full" {...props}>
								<Avatar.Root class="h-8 w-8">
									<Avatar.Fallback class="bg-indigo-600 text-xs font-bold text-white">
										KN
									</Avatar.Fallback>
								</Avatar.Root>
							</Button>
						{/snippet}
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="end" class="w-56">
						<DropdownMenu.Label class="font-normal">
							<div class="flex flex-col space-y-1">
								<p class="text-sm leading-none font-semibold">Developer Demo</p>
								<p class="text-xs leading-none text-muted-foreground">dev@koneksa.id</p>
							</div>
						</DropdownMenu.Label>
						<DropdownMenu.Separator />
						<DropdownMenu.Item>
							<a href="/dashboard/umkm" class="w-full">Panel UMKM</a>
						</DropdownMenu.Item>
						<DropdownMenu.Item>
							<a href="/dashboard/mitra" class="w-full">Panel Mitra</a>
						</DropdownMenu.Item>
						<DropdownMenu.Item>
							<a href="/dashboard/pemda" class="w-full">Panel Pemda</a>
						</DropdownMenu.Item>
						<DropdownMenu.Item>
							<a href="/dashboard/admin" class="w-full">Panel Superadmin</a>
						</DropdownMenu.Item>
						<DropdownMenu.Separator />
						<DropdownMenu.Item>
							<a href="/login" class="w-full text-rose-600">Keluar</a>
						</DropdownMenu.Item>
					</DropdownMenu.Content>
				</DropdownMenu.Root>
			</div>
		</header>

		<!-- Main Dashboard Content -->
		<div class="flex-1 bg-muted/15 p-4 sm:p-6 lg:p-8">
			{@render children()}
		</div>
	</Sidebar.Inset>
</Sidebar.Provider>

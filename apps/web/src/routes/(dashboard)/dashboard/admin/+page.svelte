<script lang="ts">
	import {
		Card,
		CardHeader,
		CardTitle,
		CardDescription,
		CardContent
	} from '$lib/components/ui/card';
	import { Button } from '$lib/components/ui/button';
	import { Badge } from '$lib/components/ui/badge';
	import * as Table from '$lib/components/ui/table';
	import { toast } from 'svelte-sonner';

	const usersDemo = [
		{
			id: 'USR-01',
			name: 'Dinas KUKM Petugas 1',
			email: 'petugas1@bandung.go.id',
			role: 'pemda',
			status: 'Aktif',
			lastLogin: '10 menit lalu'
		},
		{
			id: 'USR-02',
			name: 'PT Telkom Digital',
			email: 'kemitraan@telkom.co.id',
			role: 'mitra',
			status: 'Aktif',
			lastLogin: '1 jam lalu'
		},
		{
			id: 'USR-03',
			name: 'Kopi Puntang Sejahtera',
			email: 'puntang@kopi.id',
			role: 'umkm',
			status: 'Aktif',
			lastLogin: 'Kemarin'
		}
	];

	const auditLogs = [
		{
			time: '22 Nov 2026 18:45',
			actor: 'admin',
			action: 'user.pemda_created',
			target: 'petugas1@bandung.go.id',
			desc: 'Superadmin membuat akun petugas Pemda baru'
		},
		{
			time: '22 Nov 2026 17:30',
			actor: 'pemda',
			action: 'verification.decided',
			target: 'VER-100 (Kopi Puntang)',
			desc: 'Persetujuan verifikasi berkas UMKM'
		}
	];
</script>

<div class="mx-auto max-w-7xl space-y-6">
	<div class="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
		<div>
			<h1 class="text-2xl font-bold tracking-tight text-foreground">Panel Superadmin</h1>
			<p class="mt-1 text-xs text-muted-foreground">
				Pengawasan teknis sistem, manajemen status akun, dan penelusuran audit trail
			</p>
		</div>
		<Button
			size="sm"
			class="bg-violet-600 text-white hover:bg-violet-700"
			onclick={() => toast.success('Form akun petugas dibuka')}
		>
			+ Tambah Petugas Pemda
		</Button>
	</div>

	<!-- Stats Row -->
	<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
		<Card class="border-hairline rounded-2xl border bg-card p-5 shadow-xs">
			<p class="text-xs font-medium text-muted-foreground">Total Pengguna Terdaftar</p>
			<h3 class="mt-1 text-2xl font-bold text-foreground">1.542</h3>
			<span class="mt-2 inline-flex items-center text-[11px] font-semibold text-emerald-600">
				1.538 akun aktif (enabled)
			</span>
		</Card>

		<Card class="border-hairline rounded-2xl border bg-card p-5 shadow-xs">
			<p class="text-xs font-medium text-muted-foreground">Akun Petugas Pemda</p>
			<h3 class="mt-1 text-2xl font-bold text-foreground">12 Akun</h3>
			<span class="mt-2 inline-flex items-center text-[11px] font-medium text-muted-foreground">
				Dinas KUKM Kota Bandung
			</span>
		</Card>

		<Card class="border-hairline rounded-2xl border bg-card p-5 shadow-xs">
			<p class="text-xs font-medium text-muted-foreground">Aktivitas Audit Trail (24 Jam)</p>
			<h3 class="mt-1 text-2xl font-bold text-foreground">428 Aksi</h3>
			<span class="mt-2 inline-flex items-center text-[11px] font-semibold text-violet-600">
				Tercatat di audit_logs
			</span>
		</Card>

		<Card class="border-hairline rounded-2xl border bg-card p-5 shadow-xs">
			<p class="text-xs font-medium text-muted-foreground">Integritas Sesi & Sistem</p>
			<h3 class="mt-1 text-2xl font-bold text-foreground">100%</h3>
			<span class="mt-2 inline-flex items-center text-[11px] font-semibold text-emerald-600">
				Tidak ada anomali login
			</span>
		</Card>
	</div>

	<!-- Users Table & Audit Logs Bento -->
	<div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
		<Card class="border-hairline rounded-2xl border bg-card">
			<CardHeader>
				<CardTitle class="text-base font-bold">Daftar Akun Pengguna</CardTitle>
				<CardDescription class="text-xs">
					Pengelolaan status aktif/nonaktif akun sesuai FR-03.1
				</CardDescription>
			</CardHeader>
			<CardContent>
				<Table.Root>
					<Table.TableHeader>
						<Table.TableRow>
							<Table.TableHead class="text-xs">Nama / Email</Table.TableHead>
							<Table.TableHead class="text-xs">Peran</Table.TableHead>
							<Table.TableHead class="text-xs">Status</Table.TableHead>
							<Table.TableHead class="text-right text-xs">Aksi</Table.TableHead>
						</Table.TableRow>
					</Table.TableHeader>
					<Table.TableBody>
						{#each usersDemo as u}
							<Table.TableRow>
								<Table.TableCell class="text-xs">
									<p class="font-medium">{u.name}</p>
									<p class="text-[11px] text-muted-foreground">{u.email}</p>
								</Table.TableCell>
								<Table.TableCell class="font-mono text-xs font-semibold uppercase">
									{u.role}
								</Table.TableCell>
								<Table.TableCell class="text-xs">
									<Badge
										variant="outline"
										class="border-emerald-200 bg-emerald-50 text-emerald-700"
									>
										{u.status}
									</Badge>
								</Table.TableCell>
								<Table.TableCell class="text-right text-xs">
									<Button
										size="sm"
										variant="outline"
										class="h-7 text-xs"
										onclick={() => toast.info(`Pengaturan akun ${u.name}`)}
									>
										Kelola
									</Button>
								</Table.TableCell>
							</Table.TableRow>
						{/each}
					</Table.TableBody>
				</Table.Root>
			</CardContent>
		</Card>

		<Card class="border-hairline rounded-2xl border bg-card">
			<CardHeader>
				<CardTitle class="text-base font-bold">Riwayat Log Keamanan (Audit Trail)</CardTitle>
				<CardDescription class="text-xs">
					Pencatatan tindakan administratif sesuai FR-32 dan BR-15
				</CardDescription>
			</CardHeader>
			<CardContent class="space-y-3">
				{#each auditLogs as log}
					<div class="space-y-1 rounded-xl border border-border p-3.5">
						<div class="flex items-center justify-between text-[11px]">
							<span class="font-mono text-muted-foreground">{log.time}</span>
							<Badge variant="outline" class="font-mono text-[10px]">{log.action}</Badge>
						</div>
						<p class="text-xs font-medium text-foreground">{log.desc}</p>
						<p class="font-mono text-[11px] text-muted-foreground">
							Pelaksana: {log.actor} · Target: {log.target}
						</p>
					</div>
				{/each}
			</CardContent>
		</Card>
	</div>
</div>

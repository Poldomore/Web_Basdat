<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('db:create', function () {
    $connection = config('database.default');
    $config = config("database.connections.{$connection}", []);

    if (($config['driver'] ?? null) !== 'mysql' && ($config['driver'] ?? null) !== 'mariadb') {
        $this->info("Driver aktif adalah '{$connection}', tidak perlu membuat database MySQL.");

        return 0;
    }

    $host = $config['host'] ?? '127.0.0.1';
    $port = $config['port'] ?? '3306';
    $database = $config['database'] ?? 'last_surprise';
    $username = $config['username'] ?? 'root';
    $password = $config['password'] ?? '';
    $charset = $config['charset'] ?? 'utf8mb4';
    $collation = $config['collation'] ?? 'utf8mb4_unicode_ci';

    $safeDatabase = str_replace('`', '``', (string) $database);

    try {
        $pdo = new PDO(
            "mysql:host={$host};port={$port};charset={$charset}",
            $username,
            $password,
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
        );

        $pdo->exec("CREATE DATABASE IF NOT EXISTS `{$safeDatabase}` CHARACTER SET {$charset} COLLATE {$collation}");
        $this->info("Database MySQL '{$database}' siap digunakan."); // sintaks mysql untuk create database di php

        return 0;
    } catch (Throwable $e) {
        $this->error("Gagal terhubung ke MySQL ({$host}:{$port}): {$e->getMessage()}");
        $this->warn('Nyalakan MySQL di XAMPP dulu (klik Start pada modul MySQL di XAMPP Control Panel).');

        return 1;
    }
})->purpose('Membuat database MySQL jika belum ada');

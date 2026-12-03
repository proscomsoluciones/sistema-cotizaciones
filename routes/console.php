<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Alerta diaria a las 09:00 hora de Chile (la app trabaja en UTC; sin esto llegaba a las 05:00)
Schedule::command('app:check-alerts')->dailyAt('09:00')->timezone('America/Santiago');

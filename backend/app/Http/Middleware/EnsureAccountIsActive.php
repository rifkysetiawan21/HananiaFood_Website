<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAccountIsActive
{
    public function handle(Request $request, Closure $next): Response
    {
        if (!$request->user()->aktif) {
            return response()->json([
                'ok' => false,
                'message' => 'Akun dinonaktifkan'
            ], 403);
        }

        return $next($request);
    }
}
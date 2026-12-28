<?php

namespace App\Http\Controllers;

use App\Http\ReleaseNews;
use Inertia\Inertia;
use Inertia\Response;

class NewsController extends Controller
{
    public function index(ReleaseNews $news): Response
    {
        return Inertia::render('News', ['releases' => $news->all()]);
    }
}

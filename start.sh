#!/bin/bash

php artisan migrate --force

php artisan serve --port=8000 &
SERVE_PID=$!

php artisan queue:work --daemon &
QUEUE_PID=$!

trap "kill $SERVE_PID $QUEUE_PID 2>/dev/null; exit" SIGINT SIGTERM

npm run dev

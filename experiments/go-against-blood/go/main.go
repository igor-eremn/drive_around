//go:build !js

package main

import (
	"fmt"
	"os"
	"runtime"
	"strconv"
	"time"
)

// main takes the number of cars, steps and cores, and prints the time per
// step in nanoseconds, the average speed, the junctions crossed and a
// checksum of all the traffic.
func main() {
	count, _ := strconv.ParseUint(os.Args[1], 10, 32)
	steps, _ := strconv.ParseUint(os.Args[2], 10, 32)
	workers, err := strconv.Atoi(os.Args[3])
	if count == 0 || steps == 0 || err != nil || workers < 1 {
		fmt.Fprintln(os.Stderr, "usage: traffic CARS STEPS CORES")
		os.Exit(1)
	}
	runtime.GOMAXPROCS(workers)

	width := widthFor(count)
	cars, lanes := build(count, width)
	acc := make([]float64, count)
	advance(cars, lanes, acc, width, 0, settle, workers)
	start := time.Now()
	advance(cars, lanes, acc, width, settle, steps, workers)
	took := time.Since(start)

	sum, moves, speed := checksum(cars)
	fmt.Println(uint64(took.Microseconds())*1000/steps, uint64(speed/float64(count)*3.6), moves, sum)
}

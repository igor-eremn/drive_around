//go:build js

package main

import "unsafe"

func main() { select {} } // stay, so that the page can call simulate

// simulate is what a web page calls. It returns the checksum of the traffic.
//
//go:wasmexport simulate
func simulate(count, steps uint32) uint64 {
	width := widthFor(uint64(count))
	cars, lanes := build(uint64(count), width)
	advance(cars, lanes, make([]float64, count), width, 0, uint64(steps), 1)
	sum, _, _ := checksum(cars)
	return sum
}

// What this language knows of a city that others share.
var (
	shared      []car
	sharedLanes []lane
	decided     []float64
)

//go:wasmexport prepare
func prepare(cars, lanes uint32) {
	shared, sharedLanes, decided = make([]car, cars), make([]lane, lanes), make([]float64, cars)
}

//go:wasmexport cars_at
func carsAt() unsafe.Pointer { return unsafe.Pointer(&shared[0]) }

//go:wasmexport lanes_at
func lanesAt() unsafe.Pointer { return unsafe.Pointer(&sharedLanes[0]) }

//go:wasmexport acc_at
func accAt() unsafe.Pointer { return unsafe.Pointer(&decided[0]) }

// think decides for some of the cars in a shared city. The same as think in ../blood/main.blood.
//
//go:wasmexport think
func think(from, count, step uint32) {
	for id := int(from); id < int(from+count); id++ {
		decided[id] = acceleration(shared, sharedLanes, id, uint64(step))
	}
}

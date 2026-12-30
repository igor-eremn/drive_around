//go:build js

package main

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

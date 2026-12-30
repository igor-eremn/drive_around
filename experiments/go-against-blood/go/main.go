// A small traffic simulation, written twice: here in Go and in ../blood in Blood.
// Both must end with exactly the same traffic, so keep the two files in step.
//
// The products inside float64() may not be fused with the sum around them.
// Go would do that on some processors; Blood never does.
package main

import (
	"fmt"
	"math"
	"os"
	"runtime"
	"strconv"
	"sync"
	"time"
)

const (
	dt          = 0.1
	laneLength  = 120.0
	laneSpeed   = 13.9
	headway     = 1.1
	comfortable = 2.4
	hardest     = 7.0
	none        = math.MaxUint32
	axisSteps   = 150 // green for one direction, then for the other
	greenSteps  = 120 // the rest is amber
)

type kind struct{ length, accel, pace float64 }

// The app's cars: sedan, SUV, van, truck, hatchback, pickup, sports car, taxi, motorbike, bus.
var kinds = [10]kind{
	{4.4, 2.4, 1.00}, {4.7, 2.1, 0.97}, {5.2, 1.9, 0.95}, {6.8, 1.4, 0.86}, {3.9, 2.3, 0.98},
	{5.4, 2.0, 0.96}, {4.3, 3.4, 1.10}, {4.5, 2.4, 1.04}, {2.2, 3.2, 1.05}, {11.0, 1.2, 0.85},
}
var shares = [10]uint64{22, 18, 10, 7, 16, 9, 5, 7, 4, 2}

// Speed through a junction: straight on, left, right.
var turnSpeed = [3]float64{13.9, 7, 5}

type car struct {
	s, v         float64 // metres along the lane, metres per second
	kind, turn   uint32
	lane, next   uint32
	ahead, after uint32 // neighbours in the lane
	moves        uint32 // junctions crossed
}

type lane struct{ first, last uint32 }

func hash(x uint64) uint64 {
	x += 0x9e3779b97f4a7c15
	x = (x ^ x>>30) * 0xbf58476d1ce4e5b9
	x = (x ^ x>>27) * 0x94d049bb133111eb
	return x ^ x>>31
}

func kindFor(i uint64) uint32 {
	pick := i * 37 % 100
	for k, share := range shares {
		if pick < share {
			return uint32(k)
		}
		pick -= share
	}
	return 0
}

// choose picks the turn at the end of the lane. Lane 4n+d enters junction n
// heading east, north, west or south. The city wraps around at its edges.
func choose(c *car, id, width uint64) {
	pick := hash(id<<32|uint64(c.moves)) % 10
	c.turn = 0
	if pick >= 8 {
		c.turn = 1
	} else if pick >= 5 {
		c.turn = 2
	}
	node, heading := uint64(c.lane)/4, uint64(c.lane)%4
	switch c.turn {
	case 1:
		heading = (heading + 1) % 4
	case 2:
		heading = (heading + 3) % 4
	}
	x, y := node%width, node/width
	switch heading {
	case 0:
		x = (x + 1) % width
	case 1:
		y = (y + 1) % width
	case 2:
		x = (x + width - 1) % width
	default:
		y = (y + width - 1) % width
	}
	c.next = uint32((y*width+x)*4 + heading)
}

func build(count, width uint64) ([]car, []lane) {
	lanes := make([]lane, width*width*4)
	for i := range lanes {
		lanes[i] = lane{none, none}
	}
	cars := make([]car, 0, count)
	for i := range count {
		on := i % uint64(len(lanes))
		c := car{s: 100 - float64(i/uint64(len(lanes)))*22, kind: kindFor(i), lane: uint32(on), ahead: none, after: none}
		choose(&c, i, width)
		cars = append(cars, c)
		join(cars, lanes, uint32(i), uint32(on))
	}
	return cars, lanes
}

// join puts a car at the back of a lane.
func join(cars []car, lanes []lane, id, on uint32) {
	last := lanes[on].last
	cars[id].ahead, cars[id].after = last, none
	if last == none {
		lanes[on].first = id
	} else {
		cars[last].after = id
	}
	lanes[on].last = id
}

func follow(accel, v, wanted, gap, aheadSpeed, stand float64) float64 {
	keep := stand + max(0, float64(v*headway)+float64(v*(v-aheadSpeed))/(2*math.Sqrt(accel*comfortable)))
	pull := keep / max(gap, 0.1)
	ratio := v / wanted
	square := ratio * ratio
	return accel * (1 - float64(square*square) - float64(pull*pull))
}

func acceleration(cars []car, lanes []lane, id int, step uint64) float64 {
	c := &cars[id]
	k := &kinds[c.kind]
	left := laneLength - c.s
	limit := turnSpeed[c.turn] * k.pace
	wanted := min(laneSpeed*k.pace, math.Sqrt(float64(limit*limit)+float64(2*1.7*max(0, left))))

	if c.ahead != none {
		other := &cars[c.ahead]
		gap := other.s - kinds[other.kind].length - c.s
		return max(-hardest, follow(k.accel, c.v, wanted, gap, other.v, 2))
	}
	gap, speed, stand := left-1, 0.0, 0.6
	if mayGo(c, left, step) {
		gap, stand = 1e9, 2
		if last := lanes[c.next].last; last != none {
			other := &cars[last]
			tail := other.s - kinds[other.kind].length
			if tail > k.length+2 {
				gap, speed = left+tail, other.v
			} else {
				gap, stand = left-1, 0.6 // no room behind the junction
			}
		}
	}
	return max(-hardest, follow(k.accel, c.v, wanted, gap, speed, stand))
}

func mayGo(c *car, left float64, step uint64) bool {
	node, heading := uint64(c.lane)/4, uint64(c.lane)%4
	time := (step + node*37) % (2 * axisSteps)
	if time/axisSteps != heading%2 {
		return false
	}
	return time%axisSteps < greenSteps || c.v*c.v/(2*comfortable) > left-1
}

func drive(part []car, acc []float64) {
	for i := range part {
		c := &part[i]
		c.v = max(0, c.v+float64(acc[i]*dt))
		c.s += float64(c.v * dt)
	}
}

// cross moves cars over the junctions, always in the same order.
func cross(cars []car, lanes []lane, width uint64) {
	for on := range lanes {
		id := lanes[on].first
		if id == none || cars[id].s < laneLength {
			continue
		}
		c := &cars[id]
		lanes[on].first = c.after
		if c.after == none {
			lanes[on].last = none
		} else {
			cars[c.after].ahead = none
		}
		c.s -= laneLength
		if last := lanes[c.next].last; last != none {
			c.s = min(c.s, cars[last].s)
		}
		c.lane = c.next
		c.moves++
		join(cars, lanes, id, c.lane)
		choose(c, uint64(id), width)
	}
}

func advance(cars []car, lanes []lane, acc []float64, width, from, steps uint64, workers int) {
	chunk := (len(cars) + workers*4 - 1) / (workers * 4)
	var wg sync.WaitGroup
	parallel := func(work func(a, b int)) {
		for a := 0; a < len(cars); a += chunk {
			wg.Go(func() { work(a, min(a+chunk, len(cars))) })
		}
		wg.Wait()
	}
	for step := from; step < from+steps; step++ {
		if workers == 1 {
			for i := range acc {
				acc[i] = acceleration(cars, lanes, i, step)
			}
			drive(cars, acc)
		} else {
			parallel(func(a, b int) {
				for i := a; i < b; i++ {
					acc[i] = acceleration(cars, lanes, i, step)
				}
			})
			parallel(func(a, b int) { drive(cars[a:b], acc[a:b]) })
		}
		cross(cars, lanes, width)
	}
}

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

	width := uint64(3)
	for width*width*16 < count {
		width++
	}
	cars, lanes := build(count, width)
	acc := make([]float64, count)
	const settle = 300
	advance(cars, lanes, acc, width, 0, settle, workers)
	start := time.Now()
	advance(cars, lanes, acc, width, settle, steps, workers)
	took := time.Since(start)

	sum, moves, speed := uint64(0), uint64(0), 0.0
	for i := range cars {
		c := &cars[i]
		sum = hash(sum ^ math.Float64bits(c.s))
		sum = hash(sum ^ math.Float64bits(c.v) ^ uint64(c.lane))
		moves += uint64(c.moves)
		speed += c.v
	}
	fmt.Println(uint64(took.Microseconds())*1000/steps, uint64(speed/float64(count)*3.6), moves, sum)
}

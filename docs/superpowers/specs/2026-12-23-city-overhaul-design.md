# City overhaul: design

Date: 2026-12-23. Status: **built**. It lands before the
learning-lights work on December 26, because the model will train on this city and these cars.

## Why

The city, cars and UI look dated and behave naively. Half the map is bare pavement, cars ignore
traffic, and the panels cover much of the view.

## Approaches considered for the look

| Look | Trade-off |
|---|---|
| **Miniature city (chosen)** | Clean low-poly shapes, warm daylight, soft shadows. Traffic stays readable and it runs fast. |
| Night city | Most dramatic, but streets and buildings are harder to see. |
| Realistic | Slowest to build and run, and worst when half finished. |

## The bigger decision: rebuild the engine

The first plan kept the tile grid and its roads. Igor then asked for real multi-lane roads, a sensible
highway, more cars, and room to rethink everything.

| Option | Trade-off |
|---|---|
| Add lanes to the tile grid | Smaller change, but cars still hop tile to tile and roads stay on right angles |
| **Lane-based engine (chosen, my call)** | Replaces the simulation, protocol and renderer. Gives curved roads, real speeds and lane changes |

## Design

1. **City:** drawn on straight lines, then bent. Six road classes. A raised expressway with ramps that
   add a lane instead of cutting in.
2. **Cars:** follow at a safe distance, change lanes, and claim a clear path before entering a
   junction. Routes avoid jams, with an off switch so it can't skew the lights comparison.
3. **Look:** miniature. One warm sun, shadows rendered once, few merged meshes.
4. **Interface:** borrowed from road signs. A green guide sign for the car you follow, white plates
   for controls, Overpass lettering.
5. **Data:** the city once as JSON, then 8 bytes per car per frame.

[DOCUMENTATION.md](../../../DOCUMENTATION.md) has the details.

## Not included

Night mode, pedestrians, one-way streets, roundabouts, and emergency vehicles.

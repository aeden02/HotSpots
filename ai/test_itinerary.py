import json
import unittest
from io import BytesIO
from unittest.mock import patch

from itinerary import generate_itinerary


def spot(spot_id, lng, tag="history", **fields):
    return dict(id=spot_id, lat=35.38, lng=lng, tags=[tag], **fields)


class ItineraryTests(unittest.TestCase):
    def test_nearby_stops_fit_with_travel_and_visit_time(self):
        data = {
            "start": "12:00", "end": "14:30",
            "spots": [spot("a-museum", -94.40, "arts-and-culture"),
                      spot("b-cafe", -94.399, "food-and-drink"),
                      spot("far", -94.9, "food-and-drink")],
        }
        stops = generate_itinerary(data)["stops"]
        self.assertEqual([stop["spot"]["id"] for stop in stops], ["a-museum", "b-cafe"])
        self.assertEqual(stops[0]["endTime"], "1:30 PM")
        self.assertEqual(stops[1]["travelMinutes"], 6)
        self.assertEqual(stops[1]["time"], "1:36 PM")
        self.assertEqual(stops[1]["endTime"], "2:21 PM")

    def test_availability_and_model_timeout(self):
        data = {
            "start": "12:00", "end": "14:30", "interests": ["history"],
            "spots": [spot("closed", -94.4, availability=[]),
                      spot("open", -94.4, availability=[{"start": "13:00", "end": "14:00"}])],
        }
        with patch("itinerary.urlopen", side_effect=TimeoutError) as request:
            plan = generate_itinerary(data)
        self.assertLess(request.call_args.kwargs["timeout"], 15)
        self.assertEqual(plan["source"], "rules")
        self.assertEqual(len(plan["stops"]), 1)
        self.assertEqual(plan["stops"][0]["spot"]["id"], "open")
        self.assertEqual(plan["stops"][0]["time"], "1:00 PM")

    def test_model_ranking_and_invented_id(self):
        data = {"start": "12:00", "end": "13:00", "interests": ["history"],
                "spots": [spot("a", -94.4), spot("b", -94.4)]}
        for model_id, source, expected in [("b", "ai", "b"), ("fake", "rules", "a")]:
            content = json.dumps({"picks": [{"id": model_id, "reason": "Local history"}]})
            response = json.dumps({"message": {"content": content}})
            with patch("itinerary.urlopen", return_value=BytesIO(response.encode())):
                plan = generate_itinerary(data)
            self.assertEqual(plan["source"], source)
            self.assertEqual(plan["stops"][0]["spot"]["id"], expected)

    def test_missing_coordinates_allow_only_one_stop(self):
        data = {"start": "12:00", "end": "17:00", "spots": [{"id": "a"}, {"id": "b"}]}
        self.assertEqual(len(generate_itinerary(data)["stops"]), 1)

    def test_invalid_time_window(self):
        with self.assertRaises(ValueError):
            generate_itinerary({"start": "17:00", "end": "12:00", "spots": []})

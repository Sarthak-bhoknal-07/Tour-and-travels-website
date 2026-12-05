package com.aadishakti.tours.controller;

import com.aadishakti.tours.model.Booking;
import com.aadishakti.tours.repository.BookingRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/bookings")
@CrossOrigin(origins = "#{'${app.cors.allowed-origins}'.split(',')}")
public class BookingController {

    @Autowired
    private BookingRepository bookingRepository;

    @PostMapping
    public ResponseEntity<?> createBooking(@RequestBody Booking booking) {
        if (booking == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "Booking payload is required."));
        }
        if (isBlank(booking.getCustomerName())
                || isBlank(booking.getMobileNumber())
                || isBlank(booking.getPickupLocation())
                || isBlank(booking.getDestination())
                || booking.getTravelDate() == null
                || isBlank(booking.getTravelTime())
                || isBlank(booking.getVehicle())) {
            return ResponseEntity.badRequest().body(Map.of("error", "All required booking fields must be provided."));
        }
        if (booking.getPassengers() != null && booking.getPassengers() < 1) {
            return ResponseEntity.badRequest().body(Map.of("error", "Passengers must be at least 1."));
        }

        try {
            Booking savedBooking = bookingRepository.save(booking);
            return new ResponseEntity<>(savedBooking, HttpStatus.CREATED);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to save booking."));
        }
    }

    @GetMapping
    public ResponseEntity<?> getAllBookings() {
        try {
            List<Booking> bookings = bookingRepository.findAll();
            if (bookings.isEmpty()) {
                return new ResponseEntity<>(HttpStatus.NO_CONTENT);
            }
            return new ResponseEntity<>(bookings, HttpStatus.OK);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to fetch bookings."));
        }
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }
}

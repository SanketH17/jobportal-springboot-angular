package com.sanket.jobportal.dto;

public record LoginResponseDto(String message, UserDto user, String jwtToken) {
}

#!/usr/bin/env python3
"""
Security testing script for the backend API
Tests rate limiting, origin validation, and input validation
"""

import requests
import time
import sys

BASE_URL = "http://localhost:8000"

def test_health_check():
    """Test that health check endpoint works"""
    print("=== Test 1: Health Check ===")
    response = requests.get(f"{BASE_URL}/health")
    print(f"Status: {response.status_code}")
    print(f"Response: {response.json()}")
    assert response.status_code == 200, "Health check failed"
    print("✓ Health check passed\n")

def test_valid_request():
    """Test that valid request works"""
    print("=== Test 2: Valid Request ===")
    response = requests.post(
        f"{BASE_URL}/analyze",
        json={"repo_url": "https://github.com/django/django"},
        headers={"Origin": "http://localhost:5173"}
    )
    print(f"Status: {response.status_code}")
    if response.status_code == 200:
        data = response.json()
        print(f"Risk Level: {data['risk_level']}")
        print(f"Confidence: {data['confidence_score']}%")
        print("✓ Valid request passed\n")
    else:
        print(f"Response: {response.text}")
        print("✗ Valid request failed\n")

def test_rate_limiting():
    """Test that rate limiting returns HTTP 429"""
    print("=== Test 3: Rate Limiting ===")
    print("Making 11 rapid requests to trigger rate limit...")
    
    # Make 11 requests rapidly (limit is 10 per 60 seconds)
    for i in range(11):
        response = requests.get(
            f"{BASE_URL}/",  # Use root endpoint for faster testing
            headers={"Origin": "http://localhost:5173"}
        )
        # Requests 1-10 should succeed (i=0 to i=9)
        # Request 11 should be rate limited (i=10)
        if i < 10:
            if response.status_code != 200:
                print(f"✗ Request {i+1} unexpectedly failed with status {response.status_code}")
                print(f"Response: {response.text}")
                return
            else:
                print(f"Request {i+1}: HTTP {response.status_code} ✓")
        else:
            # 11th request (i=10) should be rate limited
            print(f"Request {i+1}: HTTP {response.status_code}")
            if response.status_code == 429:
                print(f"Response: {response.json()}")
                print("✓ Rate limiting passed (HTTP 429)")
                print("Waiting 60 seconds for rate limit window to reset...")
                time.sleep(61)  # Wait for rate limit to reset
                print("Rate limit window reset\n")
            else:
                print(f"✗ Rate limiting failed - expected 429, got {response.status_code}\n")
            return
    
    print("✗ Rate limiting test inconclusive\n")

def test_invalid_origin():
    """Test that invalid origin returns HTTP 403"""
    print("=== Test 4: Invalid Origin ===")
    response = requests.post(
        f"{BASE_URL}/analyze",
        json={"repo_url": "https://github.com/django/django"},
        headers={"Origin": "https://malicious-site.com"}
    )
    print(f"Status: {response.status_code}")
    print(f"Response: {response.json()}")
    if response.status_code == 403:
        print("✓ Origin validation passed (HTTP 403)\n")
    else:
        print(f"✗ Origin validation failed - expected 403, got {response.status_code}\n")

def test_invalid_url_characters():
    """Test that dangerous characters are blocked"""
    print("=== Test 5: Invalid URL Characters ===")
    response = requests.post(
        f"{BASE_URL}/analyze",
        json={"repo_url": "https://github.com/test/test;rm -rf /"},
        headers={"Origin": "http://localhost:5173"}
    )
    print(f"Status: {response.status_code}")
    print(f"Response: {response.json()}")
    if response.status_code == 400:
        print("✓ Input validation passed (HTTP 400)\n")
    else:
        print(f"✗ Input validation failed - expected 400, got {response.status_code}\n")

def test_non_github_url():
    """Test that non-GitHub URLs are rejected"""
    print("=== Test 6: Non-GitHub URL ===")
    response = requests.post(
        f"{BASE_URL}/analyze",
        json={"repo_url": "https://gitlab.com/some/repo"},
        headers={"Origin": "http://localhost:5173"}
    )
    print(f"Status: {response.status_code}")
    print(f"Response: {response.json()}")
    if response.status_code == 400:
        print("✓ GitHub-only validation passed (HTTP 400)\n")
    else:
        print(f"✗ GitHub-only validation failed - expected 400, got {response.status_code}\n")

def main():
    print("Backend Security Test Suite")
    print("=" * 50)
    print()
    
    try:
        test_health_check()
        test_valid_request()
        test_rate_limiting()
        test_invalid_origin()
        test_invalid_url_characters()
        test_non_github_url()
        
        print("=" * 50)
        print("All tests completed!")
        
    except requests.exceptions.ConnectionError:
        print("✗ Error: Cannot connect to backend server")
        print("Make sure the server is running: uvicorn app.main:app")
        sys.exit(1)
    except Exception as e:
        print(f"✗ Unexpected error: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()

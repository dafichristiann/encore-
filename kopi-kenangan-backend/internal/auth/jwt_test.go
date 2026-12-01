package auth

import (
	"testing"
	"time"
)

func TestPasswordAndToken(t *testing.T) {
	hash, err := HashPassword("admin123")
	if err != nil {
		t.Fatalf("hash error: %v", err)
	}
	if !CheckPassword(hash, "admin123") {
		t.Fatal("expected password check to pass")
	}
	if CheckPassword(hash, "wrong") {
		t.Fatal("expected wrong password check to fail")
	}

	secret := "test-secret"
	tok, err := SignToken(Claims{
		AdminID: 1,
		Email:   "admin@encorecoffee.id",
		Name:    "Admin",
		Role:    "super_admin",
		Exp:     time.Now().Add(time.Hour).Unix(),
	}, secret)
	if err != nil {
		t.Fatalf("sign token error: %v", err)
	}

	claims, err := VerifyToken(tok, secret)
	if err != nil {
		t.Fatalf("verify token error: %v", err)
	}
	if claims.Email != "admin@encorecoffee.id" || claims.AdminID != 1 {
		t.Fatalf("unexpected claims: %+v", claims)
	}
	if _, err := VerifyToken(tok, "wrong-secret"); err == nil {
		t.Fatal("expected wrong secret to fail verification")
	}
}

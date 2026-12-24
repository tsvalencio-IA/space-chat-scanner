package br.com.thiaguinho.central;
import android.app.Application;
import com.google.firebase.*;
import com.google.firebase.database.*;
public class CentralApp extends Application {
 public static final String WEB="https://tsvalencio-ia.github.io/space-chat-scanner/";
 public static final String RELAY="https://script.google.com/macros/s/AKfycbxlstQbhvm6FzTWEldZ6EnSAZWEdU0bakrzL4Swvwmlk1ATR9lwkwZv-B4JiiXvZh_eVQ/exec";
 public static DatabaseReference room(){return FirebaseDatabase.getInstance().getReference("rooms/scanner");}
 @Override public void onCreate(){super.onCreate(); if(FirebaseApp.getApps(this).isEmpty()) FirebaseApp.initializeApp(this,new FirebaseOptions.Builder()
 // Public client configuration already delivered by the official Central web app; no private/admin credential.
 .setApiKey("AIzaSyDXG4ULzvYlBbMSZY3p4dmNMDxUsfCvyfQ").setApplicationId("1:531545231836:web:9db4953ac771ba5c993f19").setProjectId("sala-do-scanner").setDatabaseUrl("https://sala-do-scanner-default-rtdb.firebaseio.com").build());}
}
